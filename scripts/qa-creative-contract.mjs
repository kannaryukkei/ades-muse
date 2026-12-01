#!/usr/bin/env node
/**
 * qa-creative-contract.mjs — ADES-Muse v2 (R3)
 *
 * Validates a Visual Contract v2 JSON file against schemas/visual-contract.schema.json
 * with zero external dependencies, then runs the semantic checks JSON Schema cannot
 * express (WCAG contrast recomputation and a few cross-field rules).
 *
 * Structural rules live ONLY in the schema. This file implements a deliberately small,
 * explicit subset of JSON Schema (see SUPPORTED_KEYWORDS). Any keyword outside that
 * subset makes the gate FAIL instead of being silently ignored.
 *
 * Deliberate deviation from the JSON Schema spec: minLength/maxLength are measured on
 * the TRIMMED string in Unicode code points, so whitespace-only strings can never
 * satisfy a minimum length.
 *
 * Every palette.contrast ratio is RECOMPUTED from `text` and `backgroundAsRendered`
 * with the WCAG relative-luminance formula. The claimed `ratio` and `pass` are never
 * trusted. The AA threshold is applied to the UNROUNDED ratio (4.496 must not pass
 * as 4.5).
 *
 * Structural validity is not truth: this gate cannot prove that a source truth is
 * honest, that a concept is tasteful, or that the built site follows the contract.
 *
 * R3 changes:
 *   - hex colour strings must match the FULL string, not an embedded substring;
 *   - `size` in the schema is anchored at both ends; the semantic check matches the
 *     literal values `normal` / `large` exactly (no silent `startsWith` coercion);
 *   - a few more unsupported-schema cases are covered by tests.
 *
 * Usage: node scripts/qa-creative-contract.mjs <contract.json> [schema.json]
 * Exit 0 only if every check passes; 1 on any failure; 2 on bad usage.
 */

import { readFileSync, realpathSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const defaultSchemaPath = resolve(__dirname, '../schemas/visual-contract.schema.json');

/* ------------------------------------------------------------------ */
/* Supported JSON Schema subset                                        */
/* ------------------------------------------------------------------ */

export const SUPPORTED_TYPES = ['string', 'number', 'integer', 'boolean', 'array', 'object'];

/** Keywords that carry no validation semantics and are accepted and ignored. */
export const ANNOTATION_KEYWORDS = ['$id', '$schema', '$comment', 'title', 'description', 'default', 'examples'];

/** Keywords this validator actually enforces. */
export const VALIDATION_KEYWORDS = [
  'type', 'const', 'enum',
  'required', 'properties', 'additionalProperties',
  'items', 'minItems', 'maxItems',
  'minLength', 'maxLength', 'pattern',
  'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum',
];

export const SUPPORTED_KEYWORDS = new Set([...ANNOTATION_KEYWORDS, ...VALIDATION_KEYWORDS]);

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const HEX_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function nonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function joinLabel(label, key) {
  return label ? `${label}.${key}` : key;
}

function describe(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'string') return `string "${v.length > 40 ? `${v.slice(0, 40)}…` : v}"`;
  return `${typeof v} ${String(v)}`;
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => hasOwn(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}

function matchesType(value, type) {
  switch (type) {
    case 'string': return typeof value === 'string';
    case 'boolean': return typeof value === 'boolean';
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'array': return Array.isArray(value);
    case 'object': return isPlainObject(value);
    default: return false;
  }
}

function codePointLength(s) {
  return Array.from(s.trim()).length;
}

/* ------------------------------------------------------------------ */
/* WCAG contrast                                                       */
/* ------------------------------------------------------------------ */

/**
 * Normalises a hex colour. R3: requires the WHOLE input string to be `#rgb` or
 * `#rrggbb`. Embedded substrings (`"prefix #fff"`, `"#ffffffgarbage"`,
 * `"#ffffffff"`) return null, so contrast checks can never be fooled by a
 * pattern match that only covered part of the string.
 */
export function normaliseHex(raw) {
  if (typeof raw !== 'string') return null;
  const m = raw.match(HEX_RE);
  if (!m) return null;
  const hex = m[1];
  if (hex.length === 3) return '#' + [...hex].map((c) => c + c).join('').toLowerCase();
  return '#' + hex.toLowerCase();
}

export function relativeLuminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Unrounded WCAG contrast ratio. Thresholds must be applied to this value. */
export function contrastRatioExact(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/* ------------------------------------------------------------------ */
/* Schema audit: reject anything outside the supported subset          */
/* ------------------------------------------------------------------ */

/**
 * Walks EVERY subschema (including those for fields absent from the contract) and
 * returns a list of problems. An empty list means the schema is fully enforceable
 * by this validator.
 */
export function auditSchema(node, pointer = '#') {
  const problems = [];
  if (!isPlainObject(node)) {
    return [`${pointer}: schema node must be an object`];
  }

  for (const key of Object.keys(node)) {
    if (!SUPPORTED_KEYWORDS.has(key)) {
      problems.push(`${pointer}: unsupported schema keyword "${key}"`);
    }
  }

  if (hasOwn(node, 'type') && !(typeof node.type === 'string' && SUPPORTED_TYPES.includes(node.type))) {
    problems.push(`${pointer}: unsupported "type" value ${JSON.stringify(node.type)} (supported: ${SUPPORTED_TYPES.join(', ')})`);
  }
  if (hasOwn(node, 'enum') && !(Array.isArray(node.enum) && node.enum.length > 0)) {
    problems.push(`${pointer}: "enum" must be a non-empty array`);
  }
  if (hasOwn(node, 'required')
      && !(Array.isArray(node.required) && node.required.every((k) => typeof k === 'string'))) {
    problems.push(`${pointer}: "required" must be an array of strings`);
  }
  for (const kw of ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum']) {
    if (hasOwn(node, kw) && !(typeof node[kw] === 'number' && Number.isFinite(node[kw]))) {
      problems.push(`${pointer}: "${kw}" must be a finite number`);
    }
  }
  for (const kw of ['minLength', 'maxLength', 'minItems', 'maxItems']) {
    if (hasOwn(node, kw) && !(Number.isInteger(node[kw]) && node[kw] >= 0)) {
      problems.push(`${pointer}: "${kw}" must be a non-negative integer`);
    }
  }
  if (hasOwn(node, 'pattern')) {
    if (typeof node.pattern !== 'string') {
      problems.push(`${pointer}: "pattern" must be a string`);
    } else {
      try { new RegExp(node.pattern, 'u'); } catch (err) {
        problems.push(`${pointer}: "pattern" does not compile (${err.message})`);
      }
    }
  }

  if (hasOwn(node, 'properties')) {
    if (!isPlainObject(node.properties)) {
      problems.push(`${pointer}: "properties" must be an object`);
    } else {
      for (const [k, sub] of Object.entries(node.properties)) {
        problems.push(...auditSchema(sub, `${pointer}/properties/${k}`));
      }
    }
  }
  if (hasOwn(node, 'additionalProperties')) {
    const ap = node.additionalProperties;
    if (isPlainObject(ap)) problems.push(...auditSchema(ap, `${pointer}/additionalProperties`));
    else if (typeof ap !== 'boolean') problems.push(`${pointer}: "additionalProperties" must be a boolean or a schema object`);
  }
  if (hasOwn(node, 'items')) {
    if (isPlainObject(node.items)) problems.push(...auditSchema(node.items, `${pointer}/items`));
    else problems.push(`${pointer}: "items" must be a single schema object (tuple and boolean forms are unsupported)`);
  }
  return problems;
}

/* ------------------------------------------------------------------ */
/* Recursive structural validation                                     */
/* ------------------------------------------------------------------ */

/**
 * Validates `value` against `node`, reporting through `check`. Returns true only if
 * this node AND every nested node passed. Never short-circuits, so one run reports
 * every structural failure.
 */
function validateNode(value, node, label, check) {
  if (!isPlainObject(node)) return true;
  const at = label || '(root)';
  let ok = true;
  const fail = (name, detail = '') => { check(name, false, detail); ok = false; };

  if (hasOwn(node, 'type') && !matchesType(value, node.type)) {
    fail(`${at} is of type ${node.type}`, `got ${describe(value)}`);
    return false;
  }

  if (hasOwn(node, 'const') && !deepEqual(value, node.const)) {
    fail(`${at} equals schema const ${JSON.stringify(node.const)}`, `got ${describe(value)}`);
  }

  if (Array.isArray(node.enum) && !node.enum.some((e) => deepEqual(e, value))) {
    fail(`${at} is in allowed enum [${node.enum.join(', ')}]`, `got ${describe(value)}`);
  }

  if (typeof value === 'string') {
    const len = codePointLength(value);
    if (typeof node.minLength === 'number' && len < node.minLength) {
      fail(`${at} has minLength ${node.minLength}`, `length=${len}`);
    }
    if (typeof node.maxLength === 'number' && len > node.maxLength) {
      fail(`${at} has maxLength ${node.maxLength}`, `length=${len}`);
    }
    if (typeof node.pattern === 'string' && !new RegExp(node.pattern, 'u').test(value)) {
      fail(`${at} matches pattern ${node.pattern}`, `value="${value}"`);
    }
  }

  if (typeof value === 'number') {
    if (typeof node.minimum === 'number' && value < node.minimum) fail(`${at} >= ${node.minimum}`, `got ${value}`);
    if (typeof node.maximum === 'number' && value > node.maximum) fail(`${at} <= ${node.maximum}`, `got ${value}`);
    if (typeof node.exclusiveMinimum === 'number' && value <= node.exclusiveMinimum) fail(`${at} > ${node.exclusiveMinimum}`, `got ${value}`);
    if (typeof node.exclusiveMaximum === 'number' && value >= node.exclusiveMaximum) fail(`${at} < ${node.exclusiveMaximum}`, `got ${value}`);
  }

  if (Array.isArray(value)) {
    if (typeof node.minItems === 'number' && value.length < node.minItems) {
      fail(`${at} has at least ${node.minItems} item(s)`, `count=${value.length}`);
    }
    if (typeof node.maxItems === 'number' && value.length > node.maxItems) {
      fail(`${at} has at most ${node.maxItems} item(s)`, `count=${value.length}`);
    }
    if (isPlainObject(node.items)) {
      value.forEach((item, idx) => {
        if (!validateNode(item, node.items, `${label}[${idx}]`, check)) ok = false;
      });
    }
  }

  if (isPlainObject(value)) {
    const props = isPlainObject(node.properties) ? node.properties : {};
    const required = Array.isArray(node.required) ? node.required : [];

    for (const reqKey of required) {
      const present = hasOwn(value, reqKey);
      check(`field present: ${joinLabel(label, reqKey)}`, present);
      if (!present) ok = false;
    }

    for (const actualKey of Object.keys(value)) {
      if (hasOwn(props, actualKey)) continue;
      if (node.additionalProperties === false) {
        fail(`no unexpected field: ${joinLabel(label, actualKey)}`);
      } else if (isPlainObject(node.additionalProperties)) {
        if (!validateNode(value[actualKey], node.additionalProperties, joinLabel(label, actualKey), check)) ok = false;
      }
    }

    for (const [k, sub] of Object.entries(props)) {
      if (hasOwn(value, k) && !validateNode(value[k], sub, joinLabel(label, k), check)) ok = false;
    }
  }

  return ok;
}

/* ------------------------------------------------------------------ */
/* Semantic checks JSON Schema cannot express                          */
/* ------------------------------------------------------------------ */

function runSemanticChecks(c, check) {
  if (!isPlainObject(c)) return;

  if (isPlainObject(c.palette) && Array.isArray(c.palette.tokens)) {
    const hexes = c.palette.tokens
      .map((t) => (isPlainObject(t) && typeof t.hex === 'string' && HEX_RE.test(t.hex) ? normaliseHex(t.hex) : null))
      .filter(Boolean);
    check('palette.tokens hexes are unique (3- and 6-digit forms compared equal)', new Set(hexes).size === hexes.length);
  }

  if (isPlainObject(c.palette) && Array.isArray(c.palette.contrast)) {
    c.palette.contrast.forEach((pair, i) => {
      if (!isPlainObject(pair)) return;
      const textHex = normaliseHex(pair.text);
      const renderedHex = normaliseHex(pair.backgroundAsRendered);
      // R3: exact match — `normal` and `large` are the only accepted values.
      // `startsWith` was removed so `"largest"` cannot be silently coerced to `"large"`.
      const sizeKind = pair.size === 'normal' ? 'normal' : pair.size === 'large' ? 'large' : null;

      if (!(textHex && renderedHex && sizeKind)) {
        check(`palette.contrast[${i}] contrast recomputable`, false, 'missing valid hex or normal/large size');
        return;
      }

      const threshold = sizeKind === 'large' ? 3 : 4.5;
      const exact = contrastRatioExact(textHex, renderedHex);
      const rounded = Math.round(exact * 100) / 100;
      const claimed = typeof pair.ratio === 'number' ? pair.ratio : NaN;
      const meetsAA = exact >= threshold;

      check(
        `palette.contrast[${i}] claimed ratio matches recomputed ratio`,
        Math.abs(rounded - claimed) <= 0.05,
        `claimed=${claimed}, recomputed=${rounded}:1`
      );
      check(
        `palette.contrast[${i}] meets WCAG AA (${threshold}:1 for ${sizeKind})`,
        meetsAA,
        `recomputed=${exact.toFixed(3)}:1 (unrounded)`
      );
      check(
        `palette.contrast[${i}] pass flag matches recomputed threshold`,
        pair.pass === meetsAA,
        `pass=${pair.pass}, expected=${meetsAA}`
      );
    });
  }

  if (isPlainObject(c.hero) && nonEmptyString(c.hero.desktopComposition) && nonEmptyString(c.hero.mobileComposition)) {
    check(
      'hero.mobileComposition differs from desktopComposition',
      c.hero.mobileComposition.trim() !== c.hero.desktopComposition.trim()
    );
  }

  if (isPlainObject(c.hero) && Array.isArray(c.imagery)) {
    const declaredHeroAsset = c.imagery.find((asset) =>
      isPlainObject(asset) && asset.role === 'hero' && asset.localFile === c.hero.visualAssetPath
    );
    check(
      'hero.visualAssetPath matches a declared local hero asset',
      Boolean(declaredHeroAsset),
      'hero asset path must match an imagery[] item with role=hero'
    );
    check(
      'hero.visualAssetType matches its declared imagery asset type',
      Boolean(declaredHeroAsset) && declaredHeroAsset.assetType === c.hero.visualAssetType
    );
    check(
      'hero visual is not only a technical diagram',
      Boolean(declaredHeroAsset) && declaredHeroAsset.assetType !== 'diagram'
    );
  }

  if (Array.isArray(c.imagery)) {
    const hero = c.imagery.find((asset) => isPlainObject(asset) && asset.role === 'hero');
    const offerAssets = c.imagery.filter((asset) =>
      isPlainObject(asset) && (asset.role === 'offer' || asset.role === 'product')
    );
    check(
      'imagery includes a distinct offer or product visual',
      offerAssets.some((asset) => asset.localFile && asset.localFile !== hero?.localFile),
      'include a separate visual for the actual product, service, or deliverable—not only the hero scene'
    );
    check(
      'offer/product visuals are not diagrams only',
      offerAssets.some((asset) => asset.assetType !== 'diagram'),
      'use product, service, outcome, interface, or contextual imagery for the offer'
    );
  }

  if (Array.isArray(c.imagery)) {
    const minimums = {
      hero: { long: 1920, short: 1080 },
      offer: { long: 1600, short: 1200 },
      product: { long: 1600, short: 1200 },
      proof: { long: 1400, short: 900 },
      context: { long: 1400, short: 900 },
      supporting: { long: 1200, short: 800 }
    };
    c.imagery.forEach((asset, i) => {
      if (!isPlainObject(asset) || asset.assetType === 'diagram') return;
      const floor = minimums[asset.role];
      if (!floor) return;
      check(
        `imagery[${i}] declared long-edge resolution meets ${asset.role} floor (${floor.long}px)`,
        typeof asset.minLongEdgePx === 'number' && asset.minLongEdgePx >= floor.long,
        `declared=${asset.minLongEdgePx}px, required=${floor.long}px`
      );
      check(
        `imagery[${i}] declared short-edge resolution meets ${asset.role} floor (${floor.short}px)`,
        typeof asset.minShortEdgePx === 'number' && asset.minShortEdgePx >= floor.short,
        `declared=${asset.minShortEdgePx}px, required=${floor.short}px`
      );
      check(
        `imagery[${i}] minimum display density is at least 2x`,
        typeof asset.minDisplayDpr === 'number' && asset.minDisplayDpr >= 2
      );
    });
  }

  if (Array.isArray(c.interactions)) {
    const roles = new Set(
      c.interactions.filter((item) => isPlainObject(item) && typeof item.role === 'string').map((item) => item.role)
    );
    check('interactions include a conversion action', roles.has('conversion'), 'navigation, FAQ, and decorative interactions do not count');
    check('interactions include a decision-making action', roles.has('decision'), 'include a useful selector, estimator, comparison, configurator, or equivalent');
  }

  if (isPlainObject(c.stance) && nonEmptyString(c.stance.for) && nonEmptyString(c.stance.against)) {
    check(
      'stance.for and stance.against are distinct',
      c.stance.for.trim().toLowerCase() !== c.stance.against.trim().toLowerCase()
    );
  }

  if (Array.isArray(c.precommitmentPredictions)) {
    const dims = new Set(
      c.precommitmentPredictions
        .filter((p) => isPlainObject(p) && typeof p.dimension === 'string')
        .map((p) => p.dimension)
    );
    check('precommitmentPredictions include responsive behaviour', dims.has('responsive'));
    check('precommitmentPredictions include visitor comprehension', dims.has('comprehension'));
  }
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * Runs every check and returns the ordered list of { name, ok, detail }.
 * Pure: prints nothing.
 */
export function validateContract(contract, schema) {
  const checks = [];
  const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail }); };

  const problems = auditSchema(schema);
  if (problems.length === 0) {
    check('schema uses only supported JSON Schema keywords', true);
    const schemaOk = validateNode(contract, schema, '', check);
    check('contract conforms to visual-contract.schema.json', schemaOk);
  } else {
    for (const p of problems) check(`schema is enforceable: ${p}`, false);
    check('contract conforms to visual-contract.schema.json', false, 'not evaluated: schema outside supported subset');
  }

  runSemanticChecks(contract, check);
  return checks;
}

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */

function main(argv) {
  const [contractPath, schemaArg] = argv;
  if (!contractPath) {
    console.error('Usage: node scripts/qa-creative-contract.mjs <contract.json> [schema.json]');
    return 2;
  }

  let contract;
  try {
    contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  } catch (err) {
    console.error(`FAIL  contract file unreadable or JSON does not parse — ${err.message}`);
    return 1;
  }

  let schema;
  try {
    schema = JSON.parse(readFileSync(schemaArg ? resolve(schemaArg) : defaultSchemaPath, 'utf8'));
  } catch (err) {
    console.error(`FAIL  schema file unreadable or invalid JSON — ${err.message}`);
    return 1;
  }

  const checks = validateContract(contract, schema);
  for (const { name, ok, detail } of checks) {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  }

  const failed = checks.filter((x) => !x.ok);
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed.`);
  if (failed.length) {
    console.error(`\nCONTRACT FAIL — ${failed.length} check(s) failed. Fix the contract and re-run.`);
    return 1;
  }
  console.log('\nCONTRACT PASS — Visual Contract v2 passed structural and mechanical checks.');
  return 0;
}

function isMainModule() {
  try {
    return Boolean(process.argv[1])
      && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  process.exitCode = main(process.argv.slice(2));
}
