import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { auditSchema, validateContract, normaliseHex, SUPPORTED_KEYWORDS } from '../scripts/qa-creative-contract.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const validator = resolve(root, 'scripts/qa-creative-contract.mjs');
const schemaPath = resolve(root, 'schemas/visual-contract.schema.json');
const validPath = resolve(root, 'tests/fixtures/valid-visual-contract.json');

function run(args) {
  return spawnSync(process.execPath, [validator, ...args], { encoding: 'utf8' });
}

function runFixture(name) {
  return run([resolve(root, 'tests/fixtures', name)]);
}

/** Runs the CLI on a contract object, optionally against a custom schema object. */
function runContract(contract, schema) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-contract-'));
  try {
    const contractFile = join(dir, 'contract.json');
    writeFileSync(contractFile, JSON.stringify(contract, null, 2));
    if (schema === undefined) return run([contractFile]);
    const schemaFile = join(dir, 'schema.json');
    writeFileSync(schemaFile, JSON.stringify(schema, null, 2));
    return run([contractFile, schemaFile]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function realSchema() {
  return JSON.parse(readFileSync(schemaPath, 'utf8'));
}

function validContract() {
  return JSON.parse(readFileSync(validPath, 'utf8'));
}

function expectFail(result) {
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stderr, /CONTRACT FAIL/);
}

function contrastContract(pair) {
  const contract = validContract();
  contract.palette.contrast = [pair];
  return contract;
}

/* ---------- schema / engine contract ---------- */

test('schema declares all required top-level fields present in the valid fixture', () => {
  const schema = realSchema();
  const contract = validContract();
  for (const field of schema.required) {
    assert.ok(Object.prototype.hasOwnProperty.call(contract, field), `missing required field in valid fixture: ${field}`);
  }
});

test('the real schema uses only keywords the validator supports', () => {
  assert.deepEqual(auditSchema(realSchema()), []);
  assert.ok(SUPPORTED_KEYWORDS.has('exclusiveMinimum'));
});

test('unsupported keyword at the root fails the gate instead of being ignored', () => {
  const schema = realSchema();
  schema.oneOf = [{ type: 'object' }];
  const result = runContract(validContract(), schema);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}schema is enforceable: #: unsupported schema keyword "oneOf"/);
  assert.doesNotMatch(result.stdout, /PASS {2}contract conforms/);
});

test('unsupported keyword in a subschema for an ABSENT optional field is still detected', () => {
  const schema = realSchema();
  schema.properties.project.format = 'uri'; // fixture has project, but also test brief (absent)
  schema.properties.brief.$ref = '#/definitions/x';
  const result = runContract(validContract(), schema);
  expectFail(result);
  assert.match(result.stdout, /#\/properties\/brief: unsupported schema keyword "\$ref"/);
  assert.match(result.stdout, /#\/properties\/project: unsupported schema keyword "format"/);
});

test('unsupported "type" values fail the gate', () => {
  const schema = realSchema();
  schema.properties.project.type = ['string', 'null'];
  const result = runContract(validContract(), schema);
  expectFail(result);
  assert.match(result.stdout, /unsupported "type" value/);
});

/* ---------- baseline behaviour ---------- */

test('accepts a valid Visual Contract v2 fixture', () => {
  const result = runFixture('valid-visual-contract.json');
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /CONTRACT PASS/);
  assert.match(result.stdout, /PASS {2}contract conforms to visual-contract.schema.json/);
});

test('rejects a Visual Contract whose claimed contrast ratio disagrees with WCAG computation', () => {
  const result = runFixture('invalid-visual-contract.json');
  expectFail(result);
  assert.match(result.stdout, /PASS {2}contract conforms to visual-contract\.schema\.json/);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\] claimed ratio matches recomputed ratio/);
  assert.doesNotMatch(result.stdout, /FAIL {2}contract conforms/);
});

test('rejects missing loadBearingIdea', () => {
  const contract = validContract();
  delete contract.loadBearingIdea;
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}field present: loadBearingIdea/);
  assert.match(result.stdout, /FAIL {2}contract conforms/);
});

test('reports every missing required field, not just the first', () => {
  const contract = validContract();
  delete contract.loadBearingIdea;
  delete contract.hero.framing;
  delete contract.stance.for;
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}field present: loadBearingIdea/);
  assert.match(result.stdout, /FAIL {2}field present: hero\.framing/);
  assert.match(result.stdout, /FAIL {2}field present: stance\.for/);
});

test('rejects unexpected top-level properties', () => {
  const contract = validContract();
  contract.undocumentedField = 'surprise';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}no unexpected field: undocumentedField/);
});

test('rejects unexpected properties nested inside arrays of objects', () => {
  const contract = validContract();
  contract.palette.tokens[0].extra = 'nope';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}no unexpected field: palette\.tokens\[0\]\.extra/);
});

test('rejects wrong type for numeric constraint', () => {
  const contract = validContract();
  contract.spacing.minSideGutterPx = '24';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}spacing\.minSideGutterPx is of type number/);
});

test('rejects numeric bounds (minimum, maximum, exclusiveMinimum)', () => {
  const contract = validContract();
  contract.type.bodyMinPx = 14;            // minimum 15
  contract.spacing.maxLineLengthChars = 120; // maximum 90
  contract.type.scale.ratio = 1;            // exclusiveMinimum 1
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}type\.bodyMinPx >= 15/);
  assert.match(result.stdout, /FAIL {2}spacing\.maxLineLengthChars <= 90/);
  assert.match(result.stdout, /FAIL {2}type\.scale\.ratio > 1/);
});

test('rejects array bounds (maxItems on majorDecisions, minItems on tokens)', () => {
  const contract = validContract();
  contract.majorDecisions = Array.from({ length: 6 }, () => ({ ...validContract().majorDecisions[0] }));
  contract.palette.tokens = [contract.palette.tokens[0]];
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}majorDecisions has at most 5 item\(s\)/);
  assert.match(result.stdout, /FAIL {2}palette\.tokens has at least 2 item\(s\)/);
});

test('rejects pattern violations (operatorApproval.date)', () => {
  const contract = validContract();
  contract.operatorApproval.date = '1 Dec 2026';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}operatorApproval\.date matches pattern/);
});

test('rejects a major decision whose fields are empty (schema-driven, no duplicated list)', () => {
  const contract = validContract();
  contract.majorDecisions[0].rejectedAlternative = '';
  contract.majorDecisions[0].cost = '';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}majorDecisions\[0\]\.rejectedAlternative has minLength 10/);
  assert.match(result.stdout, /FAIL {2}majorDecisions\[0\]\.cost has minLength 10/);
});

test('rejects invalid majorDecisions reasonClass enum value', () => {
  const contract = validContract();
  contract.majorDecisions[0].reasonClass = 'fashionable';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}majorDecisions\[0\]\.reasonClass is in allowed enum/);
});

test('rejects invalid sourceTruthEvidence enum value', () => {
  const contract = validContract();
  contract.stance.sourceTruthEvidence = 'GUESSWORK';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}stance\.sourceTruthEvidence is in allowed enum/);
});

test('rejects Visual Contract v1 instead of v2 via the schema const', () => {
  const contract = validContract();
  contract.schemaVersion = 1;
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}schemaVersion equals schema const 2/);
});

test('rejects whitespace-only strings for minLength', () => {
  const contract = validContract();
  contract.thesis = '                    ';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}thesis has minLength 10/);
});

test('rejects a non-object contract and unparsable JSON', () => {
  expectFail(runContract([]));
  const dir = mkdtempSync(join(tmpdir(), 'ades-bad-'));
  try {
    const file = join(dir, 'bad.json');
    writeFileSync(file, '{ not json');
    const result = run([file]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /does not parse/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('exits 2 with usage when no contract path is given', () => {
  const result = run([]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Usage:/);
});

/* ---------- R2 regression: additionalProperties result propagation ---------- */

test('REGRESSION: empty string under type.scale.clamp fails and never reports schema conformance', () => {
  const contract = validContract();
  contract.type.scale.clamp = { h1: '' };
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}type\.scale\.clamp\.h1 has minLength 1/);
  assert.match(result.stdout, /FAIL {2}contract conforms to visual-contract\.schema\.json/);
  assert.doesNotMatch(result.stdout, /PASS {2}contract conforms/);
});

test('REGRESSION: wrong type under a schema-defined additionalProperties also fails', () => {
  const contract = validContract();
  contract.type.scale.clamp = { h1: 42 };
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}type\.scale\.clamp\.h1 is of type string/);
});

test('valid non-empty clamp entries pass the schema-defined additionalProperties branch', () => {
  const contract = validContract();
  contract.type.scale.clamp = { h1: 'clamp(2rem, 5vw, 4rem)', h2: 'clamp(1.5rem, 3vw, 2.5rem)' };
  const result = runContract(contract);
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
});

test('validateContract() aggregate result is false when only a nested additionalProperties value fails', () => {
  const contract = validContract();
  contract.type.scale.clamp = { h1: '' };
  const checks = validateContract(contract, realSchema());
  const conform = checks.find((x) => x.name === 'contract conforms to visual-contract.schema.json');
  assert.equal(conform.ok, false);
});

/* ---------- WCAG recomputation ---------- */

test('3-digit hex contrast values are recomputed correctly', () => {
  const result = runContract(contrastContract({
    text: '#000', background: '#fff', backgroundAsRendered: '#fff', ratio: 21, size: 'normal', pass: true,
  }));
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
});

test('REGRESSION: 4.497:1 does not round up into a WCAG AA pass for normal text', () => {
  // #647a86 on white is 4.4969:1; rounded to 2dp it reads 4.50.
  const result = runContract(contrastContract({
    text: '#647a86', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 4.5, size: 'normal', pass: true,
  }));
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\] meets WCAG AA/);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\] pass flag matches recomputed threshold/);
});

test('an honest pass:false at 4.497:1 fails only the AA check, not the pass-flag check', () => {
  const result = runContract(contrastContract({
    text: '#647a86', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 4.5, size: 'normal', pass: false,
  }));
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\] meets WCAG AA/);
  assert.match(result.stdout, /PASS {2}palette\.contrast\[0\] pass flag matches recomputed threshold/);
});

test('large text uses the 3:1 threshold (#8a8a8a on white is 3.45:1)', () => {
  const large = runContract(contrastContract({
    text: '#8a8a8a', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 3.45, size: 'large', pass: true,
  }));
  assert.equal(large.status, 0, large.stdout + '\n' + large.stderr);

  const normal = runContract(contrastContract({
    text: '#8a8a8a', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 3.45, size: 'normal', pass: true,
  }));
  expectFail(normal);
  assert.match(normal.stdout, /FAIL {2}palette\.contrast\[0\] meets WCAG AA \(4\.5:1 for normal\)/);
});

test('contrast is computed against backgroundAsRendered, not background', () => {
  const result = runContract(contrastContract({
    text: '#000000', background: '#ffffff', backgroundAsRendered: '#111111', ratio: 21, size: 'normal', pass: true,
  }));
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\] claimed ratio matches recomputed ratio/);
});

test('contrast with an unparseable rendered colour is not silently accepted', () => {
  const result = runContract(contrastContract({
    text: '#000000', background: '#ffffff', backgroundAsRendered: '#ffffffff', ratio: 21, size: 'normal', pass: true,
  }));
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\] contrast recomputable/);
});

/* ---------- semantic checks ---------- */

test('rejects duplicate palette hexes even when written as 3- and 6-digit forms', () => {
  const contract = validContract();
  contract.palette.tokens = [
    { name: 'A', hex: '#FFF', role: 'Background' },
    { name: 'B', hex: '#ffffff', role: 'Surface' },
  ];
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}palette\.tokens hexes are unique/);
});

test('rejects identical desktop and mobile hero compositions', () => {
  const contract = validContract();
  contract.hero.mobileComposition = contract.hero.desktopComposition;
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}hero\.mobileComposition differs from desktopComposition/);
});

test('rejects identical stance.for and stance.against', () => {
  const contract = validContract();
  contract.stance.against = contract.stance.for.toUpperCase();
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}stance\.for and stance\.against are distinct/);
});

test('rejects predictions that omit responsive behaviour', () => {
  const contract = validContract();
  contract.precommitmentPredictions = contract.precommitmentPredictions.filter((p) => p.dimension !== 'responsive');
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}precommitmentPredictions include responsive behaviour/);
});

test('rejects predictions that omit visitor comprehension', () => {
  const contract = validContract();
  contract.precommitmentPredictions = contract.precommitmentPredictions.filter((p) => p.dimension !== 'comprehension');
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}precommitmentPredictions include visitor comprehension/);
});


/* ---------- R3 strict hex and exact size regressions ---------- */

test('normaliseHex accepts only a complete 3- or 6-digit hex token', () => {
  assert.equal(normaliseHex('#fff'), '#ffffff');
  assert.equal(normaliseHex('#12aBcD'), '#12abcd');
  assert.equal(normaliseHex('prefix #fff'), null);
  assert.equal(normaliseHex('#ffffffgarbage'), null);
  assert.equal(normaliseHex('#ffffffff'), null);
});

test('schema rejects embedded hex substrings in text colour values', () => {
  const contract = validContract();
  contract.palette.contrast[0].text = 'paper #000000';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /palette\.contrast\[0\]\.text matches pattern/);
});

test('schema rejects descriptive suffixes in rendered background values', () => {
  const contract = validContract();
  contract.palette.contrast[0].backgroundAsRendered = '#ffffff (flat background)';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /palette\.contrast\[0\]\.backgroundAsRendered matches pattern/);
});

test('schema rejects size values other than exact normal or large tokens', () => {
  const contract = validContract();
  contract.palette.contrast[0].size = 'largest';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /palette\.contrast\[0\]\.size matches pattern/);
});

test('semantic contrast validation does not coerce largest into large', () => {
  const contract = validContract();
  contract.palette.contrast[0].size = 'largest';
  const checks = validateContract(contract, JSON.parse(readFileSync(schemaPath, 'utf8')));
  const contrastCheck = checks.find((x) => x.name === 'palette.contrast[0] contrast recomputable');
  assert.equal(contrastCheck?.ok, false);
});

test('valid exact size tokens and bare hex colours remain accepted', () => {
  const contract = validContract();
  contract.palette.contrast[0].size = 'normal';
  contract.palette.contrast[0].text = '#000000';
  contract.palette.contrast[0].background = '#ffffff';
  contract.palette.contrast[0].backgroundAsRendered = '#ffffff';
  const result = runContract(contract);
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
});

/* ---------- commercial hero proof regressions ---------- */

test('rejects a contract without a declared hero visual asset', () => {
  const contract = validContract();
  contract.imagery = [];
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}imagery has at least 2 item\(s\)/);
  assert.match(result.stdout, /FAIL {2}hero\.visualAssetPath matches a declared local hero asset/);
});

test('rejects a hero path that does not match the local hero asset inventory', () => {
  const contract = validContract();
  contract.hero.visualAssetPath = 'assets/missing-hero.webp';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}hero\.visualAssetPath matches a declared local hero asset/);
});

test('rejects a technical diagram as the only hero visual', () => {
  const contract = validContract();
  contract.hero.visualAssetType = 'diagram';
  contract.imagery[0].assetType = 'diagram';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /hero\.visualAssetType is in allowed enum/);
});

test('rejects contracts without a conversion action', () => {
  const contract = validContract();
  contract.interactions = contract.interactions.map((item) => ({
    ...item,
    role: item.role === 'decision' ? 'supporting' : 'navigation'
  }));
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}interactions include a conversion action/);
});

test('rejects contracts without a decision-making interaction', () => {
  const contract = validContract();
  contract.interactions = contract.interactions.map((item) => ({
    ...item,
    role: item.role === 'decision' ? 'supporting' : item.role
  }));
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}interactions include a decision-making action/);
});

test('accepts a hero asset tied to the inventory and both commercial interaction roles', () => {
  const result = runFixture('valid-visual-contract.json');
  assert.equal(result.status, 0, result.stdout + '\\n' + result.stderr);
  assert.match(result.stdout, /PASS {2}hero\.visualAssetPath matches a declared local hero asset/);
  assert.match(result.stdout, /PASS {2}interactions include a conversion action/);
  assert.match(result.stdout, /PASS {2}interactions include a decision-making action/);
});

/* ---------- full-page asset coverage regressions ---------- */

test('rejects contracts that provide only a hero image and no separate offer visual', () => {
  const contract = validContract();
  contract.imagery = contract.imagery.filter((asset) => asset.role === 'hero');
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}imagery has at least 2 item/);
  assert.match(result.stdout, /FAIL {2}imagery includes a distinct offer or product visual/);
});

test('rejects reusing the hero file as the only offer/product visual', () => {
  const contract = validContract();
  const hero = contract.imagery.find((asset) => asset.role === 'hero');
  const offer = contract.imagery.find((asset) => asset.role === 'offer' || asset.role === 'product');
  offer.localFile = hero.localFile;
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}imagery includes a distinct offer or product visual/);
});

test('rejects diagram-only offer imagery', () => {
  const contract = validContract();
  const offer = contract.imagery.find((asset) => asset.role === 'offer' || asset.role === 'product');
  offer.assetType = 'diagram';
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /FAIL {2}offer\/product visuals are not diagrams only/);
});

test('accepts a distinct hero scene and separate offer visual', () => {
  const result = runFixture('valid-visual-contract.json');
  assert.equal(result.status, 0, result.stdout + '\\n' + result.stderr);
  assert.match(result.stdout, /PASS {2}imagery includes a distinct offer or product visual/);
  assert.match(result.stdout, /PASS {2}offer\/product visuals are not diagrams only/);
});

/* ---------- raster image quality floor regressions ---------- */

test('rejects a hero asset contract declaring less than 1920x1080 source pixels', () => {
  const contract = validContract();
  contract.imagery.find((asset) => asset.role === 'hero').minLongEdgePx = 1536;
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /imagery\[0\] declared long-edge resolution meets hero floor \(1920px\)/);
});

test('rejects a product asset contract declaring less than 1600x1200 source pixels', () => {
  const contract = validContract();
  const asset = contract.imagery.find((item) => item.role === 'offer' || item.role === 'product');
  asset.minShortEdgePx = 1024;
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /declared short-edge resolution meets offer floor \(1200px\)/);
});

test('rejects image display density below 2x in the Visual Contract', () => {
  const contract = validContract();
  contract.imagery[0].minDisplayDpr = 1;
  const result = runContract(contract);
  expectFail(result);
  assert.match(result.stdout, /minimum display density is at least 2x/);
});

test('accepts role-specific source resolution and 2x display density declarations', () => {
  const result = runFixture('valid-visual-contract.json');
  assert.equal(result.status, 0, result.stdout + '\\n' + result.stderr);
  assert.match(result.stdout, /declared long-edge resolution meets hero floor/);
  assert.match(result.stdout, /minimum display density is at least 2x/);
});
