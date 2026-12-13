#!/usr/bin/env node
/**
 * qa-creative-contract-v2.7.mjs — ADES-Muse v2.7
 *
 * Validates a Visual Contract JSON file against the rules in
 * schemas/visual-contract-v2.7.schema.json, WITHOUT importing ajv (hand-rolled,
 * zero dependencies). The schema file is the human-readable declaration;
 * this script is the executable enforcement of the same rules.
 *
 * This file is the v2.5 validator PLUS the v2.6 delta, exactly as the v2.5
 * file was the v2.4 validator plus its delta: the v1.2 / v2 / v2.1 /
 * validateV2_2 / validateV2_3 / validateV2_4 / validateV2_5 bodies below are
 * copied verbatim from scripts/qa-creative-contract-v2.5.mjs (frozen — their
 * check logic is untouched), with only the dispatch wiring widened in THIS
 * file to accept a 2.6 contract (the version check inside validateV2_2, and
 * the hero.maxElements ceiling 10 -> 20 for 2.4/2.5/2.6 contracts — the
 * perceived-element scale; see the comments at those sites). The new
 * work is validateV2_6() + the 2.6 dispatch branch.
 *
 * Every palette.contrast ratio is RECOMPUTED from the hex values using the
 * WCAG relative-luminance formula. The recomputed ratio is the authority:
 * a claimed ratio that disagrees with the recomputed one fails, and a pair
 * below its size threshold (normal >= 4.5:1, large >= 3:1) fails.
 *
 * Usage: node scripts/qa-creative-contract-v2.7.mjs <contract.json> [--assets-manifest <manifest.json>]
 * Exit 0 only if every check passes; exit 1 otherwise.
 *
 * Fase 14 (2026-12-12, QA_MAP.md §2): the ACTIVE v2.7 path
 * (validateV2_2–validateV2_7) was rebuilt — form checks (closed enums,
 * caps, mandatory techniques) were DELETEd or DEMOTEd to warnings, each
 * with its reason written at the site. The frozen v2 / v2.1 / v1.2
 * branches below are untouched.
 *
 * The validator dispatches on schemaVersion: 1.2 -> the v1.2 branch below,
 * 2 -> validateV2(), 2.1 -> validateV2_1() (v2 concepts + restored v1.2
 * gates), 2.2 -> validateV2_2() + validateV2_3() + validateV2_4() +
 * validateV2_5() + validateV2_6() (a v2.2 contract runs all four deltas and
 * FAILS their new gates — certify a v2.2 contract with the frozen
 * scripts/qa-creative-contract.mjs instead), 2.3 -> validateV2_2() +
 * validateV2_3() + validateV2_4() + validateV2_5() + validateV2_6() (a v2.3
 * contract runs the v2.4 + v2.5 + v2.6 deltas and FAILS their new gates —
 * certify a v2.3 contract with the frozen
 * scripts/qa-creative-contract-v2.3.mjs instead), 2.4 -> validateV2_2() +
 * validateV2_3() + validateV2_4() + validateV2_5() + validateV2_6() (a v2.4
 * contract runs the v2.5 + v2.6 deltas and FAILS their new gates — certify
 * a v2.4 contract with the frozen
 * scripts/qa-creative-contract-v2.4.mjs instead), 2.5 -> validateV2_2() +
 * validateV2_3() + validateV2_4() + validateV2_5() + validateV2_6() (a v2.5
 * contract runs the v2.6 delta and FAILS its new gates — certify a v2.5
 * contract with the frozen scripts/qa-creative-contract-v2.5.mjs instead),
 * 2.6 -> validateV2_2() + validateV2_3() + validateV2_4() + validateV2_5()
 * + validateV2_6() (v2.5 base + the G1 signature fix: motion.vocabulary,
 * motion.interactions, motion.signature declared once per build, motion.
 * rejected, and budget.maxInteractionsPerSection / maxSignatureElements).
 * --assets-manifest supplies {filename: bytes} evidence for
 * binary images when the run cannot see them on disk (see validateV2_1).
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HEX_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;
const HERO_FRAMINGS = ['full-bleed-photo', 'immersive-image', 'editorial-asymmetric', 'text-led', 'interaction-led'];

const checks = []; // { name, ok, detail }
function check(name, ok, detail = '') {
  checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

// Fase 14 (QA_MAP §0/§2): DEMOTE — a warning is diagnostic only. It is
// printed, never recorded in `checks`, and never changes the exit code.
// Only checks that stay hard gates use check(); everything the map demotes
// uses warn(), and only fires when the old condition would have failed.
function warn(name, detail = '') {
  console.log(`WARN  ${name}${detail ? ` — ${detail}` : ''}`);
}

// ---------------------------------------------------------------- WCAG colour
/** Extract the first hex colour from a string ("#123524", "paper #F6F1E7",
 *  "#123524 solid (darkest stop)"). Returns a normalised #RRGGBB or null.
 *  The 6-digit alternative is tried first — otherwise "#F6F1E7" would match
 *  as the 3-digit "#F6F" and expand to the wrong colour. */
function normaliseHex(raw) {
  if (typeof raw !== 'string') return null;
  const m = raw.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/);
  if (!m) return null;
  const hex = m[1];
  if (hex.length === 3) return '#' + [...hex].map((c) => c + c).join('').toLowerCase();
  return '#' + hex.toLowerCase();
}

function relativeLuminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

// WCAG contrast ratio, UNROUNDED. The threshold comparison must use the
// real value: a 4.497:1 pair is below AA and must fail, even though it
// displays as 4.50. Fixed 2026-12-02 — the old code rounded to 2 decimals
// here, so 4.497 read as 4.50 and passed.
function contrastRatioRaw(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

// WCAG contrast ratio, rounded to 2 decimals — DISPLAY ONLY. Never use
// this value for a threshold comparison; compare contrastRatioRaw.
function contrastRatio(hexA, hexB) {
  return Math.round(contrastRatioRaw(hexA, hexB) * 100) / 100;
}

// ------------------------------------------------------------------- helpers
function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}
function nonEmptyString(v, min = 1) {
  return typeof v === 'string' && v.trim().length >= min;
}

// Flush stdout/stderr before exiting. console.log to a pipe is async, and
// process.exit() discards queued writes — reproduced 2026-12-02: 3/30
// parallel validator runs lost the ENTIRE stdout (0 FAIL lines, exit 1,
// verdict on stderr only), which made npm test flake on a different
// variant test each run. The empty write's callback fires after the
// queued output drains; only then do we exit, with the same code.
function exitAfterFlush(code) {
  process.exitCode = code;
  let pending = 2;
  const done = () => { if (--pending === 0) process.exit(code); };
  process.stdout.write('', done);
  process.stderr.write('', done);
}

// ---------------------------------------------------------------------- main
const [,, contractPath] = process.argv;
if (!contractPath) {
  console.error('Usage: node scripts/qa-creative-contract-v2.6.mjs <contract.json>');
  // Raw process.exit here, not exitAfterFlush: the preamble prints one
  // line and execution MUST stop — a deferred exit would fall through
  // into the contract read with contractPath unset and crash.
  process.exit(2);
}

// v2.1 binary-asset evidence (see validateV2_1): --assets-manifest <json>
// maps {filename: bytes} from a repo tree listing. Parsed up front, like
// the draft; only v2.1 binary-image checks consult it.
const manifestFlag = process.argv.indexOf('--assets-manifest');
let assetsManifest = null;
if (manifestFlag !== -1) {
  const manifestPath = process.argv[manifestFlag + 1];
  if (!manifestPath) {
    console.error('Usage: node scripts/qa-creative-contract-v2.6.mjs <contract.json> [--assets-manifest <manifest.json>]');
    process.exit(2);
  }
  try {
    assetsManifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    console.error(`FAIL  assets manifest unreadable — ${err.message}`);
    process.exit(1);
  }
}

let raw;
try {
  raw = readFileSync(contractPath, 'utf8');
} catch (err) {
  console.error(`FAIL  contract file unreadable — ${err.message}`);
  process.exit(1);
}

let c;
try {
  c = JSON.parse(raw);
} catch (err) {
  console.error(`FAIL  contract JSON does not parse — ${err.message}`);
  process.exit(1);
}
if (!isPlainObject(c)) {
  console.error('FAIL  contract must be a JSON object at the top level');
  process.exit(1);
}


// Visual Contract v2 has a distinct schema. Preserve the v1.2 validator below.
function validateV2(c) {
  const required = ['schemaVersion','project','brief','thesis','feeling','visitorJob','primaryAction','mustNotDo','hardestConstraint','palette','type','hero','sections','spacing','imagery','interactions','banList','antiDefault','aestheticRisk','signatureElement','operatorApproval','stance','loadBearingIdea','majorDecisions','precommitmentPredictions'];
  for (const k of required) check('v2 field present: ' + k, k in c);
  for (const k of Object.keys(c)) check('v2 known top-level field: ' + k, required.includes(k));
  check('schemaVersion is exactly 2', c.schemaVersion === 2);
  for (const k of ['project','brief','thesis','feeling','visitorJob','primaryAction','mustNotDo','hardestConstraint','aestheticRisk','signatureElement','loadBearingIdea']) check('v2 ' + k + ' is non-empty', nonEmptyString(c[k], k === 'thesis' ? 10 : 3));

  check('v2 palette is an object', isPlainObject(c.palette));
  if (isPlainObject(c.palette)) {
    const tokens = Array.isArray(c.palette.tokens) ? c.palette.tokens : [];
    check('v2 palette has at least two tokens', tokens.length >= 2);
    tokens.forEach((t,i) => check('v2 palette token ' + i + ' has name, role and valid hex', isPlainObject(t) && nonEmptyString(t.name) && nonEmptyString(t.role) && HEX_RE.test(t.hex ?? '')));
    check('v2 palette token hexes are unique', new Set(tokens.map(t => String(t?.hex ?? '').toLowerCase())).size === tokens.length);
    const pairs = Array.isArray(c.palette.contrast) ? c.palette.contrast : [];
    check('v2 palette contrast is non-empty', pairs.length > 0);
    pairs.forEach((p,i) => {
      const fg=normaliseHex(p?.text), bg=normaliseHex(p?.background), rendered=normaliseHex(p?.backgroundAsRendered);
      const kind=typeof p?.size==='string' && p.size.startsWith('large') ? 'large' : typeof p?.size==='string' && p.size.startsWith('normal') ? 'normal' : null;
      const valid=isPlainObject(p) && fg && bg && rendered && kind && typeof p.ratio==='number' && typeof p.pass==='boolean';
      check('v2 contrast ' + i + ' has complete colour evidence', !!valid);
      if(valid){const actual=contrastRatio(fg,rendered), raw=contrastRatioRaw(fg,rendered), threshold=kind==='large'?3:4.5;
        check('v2 contrast ' + i + ' claimed ratio matches ' + actual, Math.abs(actual-p.ratio)<=0.05);
        check('v2 contrast ' + i + ' meets WCAG AA', raw>=threshold && p.pass===(raw>=threshold),
          raw>=threshold ? '' : `unrounded ${raw.toFixed(5)}:1 is below WCAG AA for ${kind} text`);
      }
    });
  }

  check('v2 type is an object', isPlainObject(c.type));
  if(isPlainObject(c.type)){
    check('v2 type has one or two families',Array.isArray(c.type.families)&&c.type.families.length>=1&&c.type.families.length<=2);
    check('v2 bodyMinPx >= 15',typeof c.type.bodyMinPx==='number'&&c.type.bodyMinPx>=15);
    check('v2 labelMinPx >= 11',typeof c.type.labelMinPx==='number'&&c.type.labelMinPx>=11);
    check('v2 type scale is valid',isPlainObject(c.type.scale)&&c.type.scale.basePx>0&&c.type.scale.ratio>1);
  }

  check('v2 hero is an object',isPlainObject(c.hero));
  if(isPlainObject(c.hero)){
    check('v2 hero framing is recognised',HERO_FRAMINGS.includes(c.hero.framing));
    for(const k of ['desktopComposition','mobileComposition','visualAssetPath','visualAssetType','visualAssetPurpose']) check('v2 hero '+k+' is non-empty',nonEmptyString(c.hero[k],3));
    check('v2 desktop/mobile compositions differ',c.hero.desktopComposition!==c.hero.mobileComposition);
    check('v2 primary CTA is complete',isPlainObject(c.hero.primaryCTA)&&['label','destination','expectedResult'].every(k=>nonEmptyString(c.hero.primaryCTA[k],3)));
  }

  check('v2 sections is non-empty',Array.isArray(c.sections)&&c.sections.length>0);
  if(Array.isArray(c.sections)){
    c.sections.forEach((s,i)=>check('v2 section '+i+' has name, purpose and visual idea',isPlainObject(s)&&nonEmptyString(s.name)&&nonEmptyString(s.purpose,3)&&nonEmptyString(s.visualIdea,5)));
    const ideas=c.sections.map(s=>String(s?.visualIdea??'').trim().toLowerCase()).filter(Boolean);
    check('v2 section visual ideas are distinct',new Set(ideas).size===ideas.length);
  }

  check('v2 spacing is an object',isPlainObject(c.spacing));
  if(isPlainObject(c.spacing)){
    check('v2 minSideGutterPx >= 16',typeof c.spacing.minSideGutterPx==='number'&&c.spacing.minSideGutterPx>=16);
    check('v2 maxLineLengthChars is 1–90',typeof c.spacing.maxLineLengthChars==='number'&&c.spacing.maxLineLengthChars>0&&c.spacing.maxLineLengthChars<=90);
  }

  check('v2 imagery is non-empty',Array.isArray(c.imagery)&&c.imagery.length>0);
  if(Array.isArray(c.imagery)) c.imagery.forEach((img,i)=>{
    for(const k of ['source','rights','crop','localFile','loadEvidence','role','assetType','subject','purpose']) check('v2 imagery['+i+'].'+k+' present',nonEmptyString(img?.[k]));
    const local=img?.localFile;
    check('v2 imagery['+i+'] local path is not a URL',typeof local==='string'&&!local.startsWith('http://')&&!local.startsWith('https://')&&!local.startsWith('//'));
    if(nonEmptyString(local)&&!local.startsWith('http://')&&!local.startsWith('https://')) check('v2 imagery['+i+'] file exists',existsSync(join(dirname(resolve(contractPath)),local)),local);
  });

  check('v2 interactions is non-empty',Array.isArray(c.interactions)&&c.interactions.length>0);
  if(Array.isArray(c.interactions)) c.interactions.forEach((it,i)=>{for(const k of ['name','purpose','expectedBehaviour','reducedMotion'])check('v2 interaction['+i+'].'+k+' present',nonEmptyString(it?.[k],3));});
  check('v2 banList is non-empty',Array.isArray(c.banList)&&c.banList.length>0&&c.banList.every(x=>nonEmptyString(x)));
  check('v2 antiDefault is complete',isPlainObject(c.antiDefault)&&nonEmptyString(c.antiDefault.genericDefault,10)&&nonEmptyString(c.antiDefault.whatChanged,10));
  check('v2 stance is complete',isPlainObject(c.stance)&&nonEmptyString(c.stance.sourceTruth,10)&&['USER-PROVIDED','VERIFIED','INFERRED'].includes(c.stance.sourceTruthEvidence)&&nonEmptyString(c.stance.for,5)&&nonEmptyString(c.stance.against,5));
  check('v2 operator approval is complete',isPlainObject(c.operatorApproval)&&nonEmptyString(c.operatorApproval.by)&&/^\d{4}-\d{2}-\d{2}$/.test(c.operatorApproval.date??'')&&nonEmptyString(c.operatorApproval.version));

  check('v2 has 3–5 major decisions',Array.isArray(c.majorDecisions)&&c.majorDecisions.length>=3&&c.majorDecisions.length<=5);
  if(Array.isArray(c.majorDecisions)) c.majorDecisions.forEach((d,i)=>{
    for(const k of ['decision','rejectedAlternative','reasonClass','reason','cost','mitigation'])check('v2 decision['+i+'].'+k+' present',nonEmptyString(d?.[k],5));
    check('v2 decision['+i+'] reason class recognised',['timeless','trend','original','novel'].includes(d?.reasonClass));
  });
  check('v2 has 2–3 pre-render predictions',Array.isArray(c.precommitmentPredictions)&&c.precommitmentPredictions.length>=2&&c.precommitmentPredictions.length<=3);
  if(Array.isArray(c.precommitmentPredictions)) c.precommitmentPredictions.forEach((p,i)=>{
    check('v2 prediction['+i+'] has dimension, claim, viewport and passSignal',isPlainObject(p)&&['dimension','claim','viewport','passSignal'].every(k=>nonEmptyString(p[k],5)));
    check('v2 prediction['+i+'] dimension recognised',['perception','comprehension','responsive'].includes(p?.dimension));
  });
  const pagePath=join(dirname(resolve(contractPath)),'index.html');
  let pageSrc=''; try{pageSrc=readFileSync(pagePath,'utf8');}catch{}
  check('v2 page contains prefers-reduced-motion guard',pageSrc.includes('prefers-reduced-motion'),pageSrc?'guard present':'index.html not found: '+pagePath);
}

// Visual Contract v2.1: v2's taste-judgment concepts (stance, loadBearingIdea,
// majorDecisions, precommitmentPredictions) PLUS the v1.2 gates v2 dropped
// (hero evidence / visualSubject / crowding budget, text cap, full motion
// budget, distinct section ideas, kind). The CTA lives at hero.primaryCTA
// only — a top-level `cta` is a half-migrated v1.2 leftover and fails loudly.
// Spec: archive/docs/v2.1/validator-design.md. Draft: check-v21.mjs (237 checks);
// this merge adds the design's P4 (palette.contrastNote), which the draft
// omitted, so the merged function runs 238 checks on the migrated Roda Pagi
// contract. Check names are the draft's verbatim, so the negative controls
// stay comparable (v1.2 contract: 32 fails; broken copy: exactly 3).
function validateV2_1(c) {
  const REQUIRED_V21 = ['thesis', 'feeling', 'visitorJob', 'primaryAction', 'mustNotDo',
    'hardestConstraint', 'palette', 'type', 'hero', 'sections', 'spacing',
    'imagery', 'interactions', 'banList', 'antiDefault', 'aestheticRisk',
    'signatureElement', 'operatorApproval', 'text', 'motion',
    'schemaVersion', 'project', 'brief',
    'stance', 'loadBearingIdea', 'majorDecisions', 'precommitmentPredictions'];

  // The site sits beside the contract (index.html + motion files + images).
  // pageSrc is read once: the anchor checks (H8/H9) and the reduced-motion
  // guard (M10) both need the built page.
  const siteDir = dirname(resolve(contractPath));
  const pagePath = join(siteDir, 'index.html');
  let pageSrc = '';
  let pageFound = false;
  try { pageSrc = readFileSync(pagePath, 'utf8'); pageFound = true; } catch { /* reported by the checks that need the page */ }

  // Binary-asset existence, honest by construction (design §4). Returns true
  // (verified present), false (verified missing) or null (NOT VERIFIED).
  // - With --assets-manifest: the manifest ({filename: bytes} from a repo
  //   tree listing) is the evidence — this is how a contract is validated
  //   when its images cannot be fetched (the GitHub connector is UTF-8-only).
  // - Without a manifest, in a real checkout (index.html present): the file
  //   is checked on disk, and must be real (size > 0) — a zero-byte or
  //   placeholder image never satisfies the check.
  // - Without a manifest and without a site dir (a bare contract fetched
  //   without its images): NOT VERIFIED, never a silent pass and never a
  //   false "missing" — the run simply cannot tell.
  // Text assets are always checked on disk with existsSync, exactly as the
  // v1.2 branch does (motion files, index.html).
  const BINARY_RE = /\.(jpg|jpeg|png|gif|webp|avif)$/i;
  function assetExistsV21(localFile) {
    const base = localFile.split('/').pop();
    if (BINARY_RE.test(base)) {
      if (assetsManifest) return typeof assetsManifest[base] === 'number' && assetsManifest[base] > 0;
      if (pageFound) {
        try { return statSync(join(siteDir, localFile)).size > 0; } catch { return false; }
      }
      return null;
    }
    return existsSync(join(siteDir, localFile));
  }

  // --- shape / version ---
  for (const f of REQUIRED_V21) check(`field present: ${f}`, f in c);
  for (const k of Object.keys(c)) check(`no unexpected top-level field: ${k}`, REQUIRED_V21.includes(k));
  check('schemaVersion is exactly 2.1', c.schemaVersion === 2.1, `schemaVersion=${c.schemaVersion}`);
  // The one relocation: a top-level cta is a v1.2 leftover and fails loudly,
  // so a half-migrated contract can never pass as v2.1.
  check('no top-level cta object (CTA lives at hero.primaryCTA in v2.1)',
    !('cta' in c), 'cta' in c ? 'migrate cta.primary -> hero.primaryCTA.label, cta.placement -> hero.primaryCTA.placement' : 'CTA is at hero.primaryCTA');

  // --- one-line fields (v1.2 branch) ---
  check('thesis is one sentence (>= 10 chars)', nonEmptyString(c.thesis, 10));
  check('feeling present', nonEmptyString(c.feeling, 3));
  check('visitorJob present', nonEmptyString(c.visitorJob, 3));
  check('primaryAction present', nonEmptyString(c.primaryAction, 3));
  check('mustNotDo present', nonEmptyString(c.mustNotDo, 3));
  check('hardestConstraint present', nonEmptyString(c.hardestConstraint, 3));
  check('aestheticRisk is one justified risk (>= 10 chars)', nonEmptyString(c.aestheticRisk, 10));
  check('signatureElement present (>= 5 chars)', nonEmptyString(c.signatureElement, 5));
  check('project present', nonEmptyString(c.project));
  check('brief present', nonEmptyString(c.brief));
  check('loadBearingIdea present (>= 10 chars)', nonEmptyString(c.loadBearingIdea, 10));

  // --- palette: tokens + contrast RECOMPUTED (v2-style, 3 checks per pair) ---
  // NOTE: this follows the draft, not the v1.2 branch's 8-checks-per-pair
  // shape. The authority is identical — claimed vs recomputed (±0.05),
  // recomputed vs threshold, pass flag vs threshold — and the check count
  // stays comparable to the verified draft (237 + P4 = 238). The v1.2
  // branch's per-hex / per-size presence checks are folded into the single
  // "ratio recomputable" gate below: a pair with no hex or no size fails
  // there instead of passing silently.
  if (!isPlainObject(c.palette)) {
    check('palette is an object', false);
  } else {
    const tokens = c.palette.tokens;
    check('palette.tokens is an array of >= 2', Array.isArray(tokens) && tokens.length >= 2);
    if (Array.isArray(tokens)) {
      tokens.forEach((t, i) => check(`palette.tokens[${i}] has name + role + valid hex`,
        isPlainObject(t) && nonEmptyString(t.name) && nonEmptyString(t.role) && HEX_RE.test(t.hex ?? '')));
      const hexes = tokens.map((t) => t?.hex).filter(Boolean);
      check('palette.tokens hexes are unique', new Set(hexes.map((h) => h.toLowerCase())).size === hexes.length);
    }
    const contrast = c.palette.contrast;
    check('palette.contrast is a non-empty array', Array.isArray(contrast) && contrast.length >= 1);
    if (Array.isArray(contrast)) {
      contrast.forEach((pair, i) => {
        const label = `palette.contrast[${i}]`;
        const textHex = normaliseHex(pair?.text);
        const rendered = normaliseHex(pair?.backgroundAsRendered);
        const sizeKind = typeof pair?.size === 'string' && pair.size.startsWith('large') ? 'large'
          : typeof pair?.size === 'string' && pair.size.startsWith('normal') ? 'normal' : null;
        if (!(rendered && textHex && sizeKind)) { check(`${label}: ratio recomputable`, false); return; }
        const computed = contrastRatio(textHex, rendered);
        const raw = contrastRatioRaw(textHex, rendered);
        const threshold = sizeKind === 'large' ? 3 : 4.5;
        check(`${label}: claimed ratio ${pair.ratio} matches recomputed ${computed}`,
          Math.abs(computed - (pair.ratio ?? NaN)) <= 0.05, `recomputed ${computed}:1`);
        check(`${label}: ratio ${computed}:1 >= ${threshold}:1 (${sizeKind})`, raw >= threshold,
          raw >= threshold ? '' : `unrounded ${raw.toFixed(5)}:1 is below WCAG AA for ${sizeKind} text`);
        check(`${label}: pass flag matches the threshold`, pair.pass === (raw >= threshold));
      });
    }
    // Design P4 (not in the draft): palette.contrastNote is optional, but
    // if present it must be a non-empty string — it legitimises the note
    // the Roda Pagi contract already carries.
    check('palette.contrastNote, if present, is a non-empty string',
      !('contrastNote' in c.palette) || nonEmptyString(c.palette.contrastNote),
      'contrastNote' in c.palette ? 'contrastNote present' : 'no contrastNote — optional');
  }

  // --- type (v1.2 branch) ---
  if (!isPlainObject(c.type)) check('type is an object', false);
  else {
    check('type.families has 1–2 families', Array.isArray(c.type.families) && c.type.families.length >= 1 && c.type.families.length <= 2);
    check('type.bodyMinPx >= 15', typeof c.type.bodyMinPx === 'number' && c.type.bodyMinPx >= 15);
    check('type.labelMinPx >= 11', typeof c.type.labelMinPx === 'number' && c.type.labelMinPx >= 11);
    check('type.scale is valid', isPlainObject(c.type.scale) && c.type.scale.basePx > 0 && c.type.scale.ratio > 1);
  }

  // --- hero: v1.2 gates (restored) + v2 asset fields + canonical CTA (v2.1) ---
  if (!isPlainObject(c.hero)) check('hero is an object', false);
  else {
    const h = c.hero;
    check('hero.framing is one of the five framings', HERO_FRAMINGS.includes(h.framing));
    check('hero.desktopComposition present (>= 10 chars)', nonEmptyString(h.desktopComposition, 10));
    check('hero.mobileComposition present and independent (>= 10 chars)', nonEmptyString(h.mobileComposition, 10));
    check('hero.mobileComposition differs from desktopComposition', h.mobileComposition !== h.desktopComposition);
    check('hero.evidence is short evidence text below the hero (10–140 chars)',
      typeof h.evidence === 'string' && h.evidence.trim().length >= 10 && h.evidence.trim().length <= 140,
      typeof h.evidence === 'string' ? `"${h.evidence}"` : 'missing');
    check('hero.visualSubject states what the hero visual depicts (>= 3 chars)', nonEmptyString(h.visualSubject, 3));
    check('hero.maxElements is a crowding budget (integer 1–10)',
      Number.isInteger(h.maxElements) && h.maxElements >= 1 && h.maxElements <= 10, `maxElements=${h.maxElements}`);
    for (const k of ['visualAssetPath', 'visualAssetType', 'visualAssetPurpose'])
      check(`hero.${k} is non-empty`, nonEmptyString(h[k], k === 'visualAssetPath' ? 1 : 3));
    const ap = h.visualAssetPath;
    check('hero.visualAssetPath is a local path (no URL)',
      typeof ap === 'string' && !/^https?:\/\//i.test(ap) && !ap.startsWith('//'));
    if (nonEmptyString(ap)) {
      const ex = assetExistsV21(ap);
      check('hero.visualAssetPath file exists', ex === true,
        ex === true ? '' : ex === null ? 'NOT VERIFIED — no assets manifest and binary assets cannot be checked without a site dir' : `missing: ${ap}`);
    }
    // Canonical CTA (v2.1): label + destination + expectedResult + placement.
    const pcta = h.primaryCTA;
    check('hero.primaryCTA is complete (label + destination + expectedResult + placement)',
      isPlainObject(pcta) && ['label', 'destination', 'expectedResult', 'placement'].every((k) => nonEmptyString(pcta[k], 3)),
      isPlainObject(pcta) ? `"${pcta.label ?? '?'}" -> ${pcta.destination ?? '?'}` : 'missing');
    if (isPlainObject(pcta) && nonEmptyString(pcta.destination)) {
      if (pcta.destination.startsWith('#')) {
        const id = pcta.destination.slice(1);
        check(`hero.primaryCTA.destination #${id} exists in the built page`,
          pageSrc.includes(`id="${id}"`), pageSrc ? `id="${id}" ${pageSrc.includes(`id="${id}"`) ? 'found' : 'NOT FOUND in index.html'}` : 'index.html not found');
      } else {
        check('hero.primaryCTA.destination is an anchor or URL', /^https?:\/\//i.test(pcta.destination) || pcta.destination.startsWith('/'));
      }
    }
    if (h.secondaryCTA !== undefined) {
      check('hero.secondaryCTA has label + destination',
        isPlainObject(h.secondaryCTA) && nonEmptyString(h.secondaryCTA.label, 3) && nonEmptyString(h.secondaryCTA.destination));
      if (isPlainObject(h.secondaryCTA) && h.secondaryCTA.destination?.startsWith('#')) {
        const id = h.secondaryCTA.destination.slice(1);
        check(`hero.secondaryCTA.destination #${id} exists in the built page`, pageSrc.includes(`id="${id}"`));
      }
    }
  }

  // --- text discipline (v1.2 branch, restored) ---
  if (!isPlainObject(c.text)) check('text is an object', false);
  else check('text.maxWordsPerSection is a cap (20–300 words)',
    typeof c.text.maxWordsPerSection === 'number' && c.text.maxWordsPerSection >= 20 && c.text.maxWordsPerSection <= 300,
    `maxWordsPerSection=${c.text.maxWordsPerSection}`);

  // --- motion budget (v1.2 branch, restored — incl. the parallax rules) ---
  const MOTION_LIBS_V21 = ['gsap', 'css-only', 'vanilla-js', 'none'];
  if (!isPlainObject(c.motion)) check('motion is an object', false);
  else {
    const m = c.motion;
    check('motion.library is gsap | css-only | vanilla-js | none', MOTION_LIBS_V21.includes(m.library));
    check('motion.files is an array', Array.isArray(m.files));
    if (Array.isArray(m.files)) m.files.forEach((f, i) => {
      const isUrl = typeof f === 'string' && (/^https?:\/\//i.test(f) || f.startsWith('//'));
      check(`motion.files[${i}] is a local path (no CDN URL)`, nonEmptyString(f) && !isUrl);
      if (nonEmptyString(f) && !isUrl) check(`motion.files[${i}] exists on disk`, existsSync(join(siteDir, f)));
    });
    check('motion.heroLoadInMs is an integer 0–1200', Number.isInteger(m.heroLoadInMs) && m.heroLoadInMs >= 0 && m.heroLoadInMs <= 1200);
    check('motion.revealCount is an integer >= 0', Number.isInteger(m.revealCount) && m.revealCount >= 0);
    check('motion.parallaxPct is an integer 0–10', Number.isInteger(m.parallaxPct) && m.parallaxPct >= 0 && m.parallaxPct <= 10);
    check('motion.parallaxCentred is true when parallaxPct > 0', m.parallaxPct === 0 || m.parallaxCentred === true);
    check('motion.parallaxOversizePct covers the drift (oversizePct >= parallaxPct)',
      Number.isInteger(m.parallaxOversizePct) && m.parallaxOversizePct >= 0 && m.parallaxOversizePct >= (m.parallaxPct ?? 0));
    check('motion.reducedMotion is true', m.reducedMotion === true);
    if (m.library === 'none') check('motion.library "none" means no motion declared',
      (Array.isArray(m.files) && m.files.length === 0) && m.heroLoadInMs === 0 && m.revealCount === 0 && m.parallaxPct === 0);
    check('built index.html contains a prefers-reduced-motion guard', pageSrc.includes('prefers-reduced-motion'),
      pageSrc ? 'guard present' : `index.html not found (${pagePath})`);
  }

  // --- sections (v1.2 branch: distinct visual ideas) ---
  if (!Array.isArray(c.sections) || c.sections.length < 1) check('sections is a non-empty array', false);
  else {
    c.sections.forEach((s, i) => check(`sections[${i}] (${s?.name ?? '?'}) has a named visualIdea`,
      isPlainObject(s) && nonEmptyString(s.name) && nonEmptyString(s.purpose, 3) && nonEmptyString(s.visualIdea, 5)));
    const ideas = c.sections.map((s) => (s?.visualIdea ?? '').trim().toLowerCase()).filter(Boolean);
    check('sections visualIdea values are all distinct (no monotony)', new Set(ideas).size === ideas.length);
  }

  // --- spacing (v1.2 branch) ---
  if (!isPlainObject(c.spacing)) check('spacing is an object', false);
  else {
    check('spacing.minSideGutterPx >= 16', typeof c.spacing.minSideGutterPx === 'number' && c.spacing.minSideGutterPx >= 16);
    check('spacing.maxLineLengthChars is 1–90', typeof c.spacing.maxLineLengthChars === 'number' && c.spacing.maxLineLengthChars > 0 && c.spacing.maxLineLengthChars <= 90);
  }

  // --- imagery: v1.2 kind + v2 role/assetType/subject/purpose (v2.1 union) ---
  if (!Array.isArray(c.imagery) || c.imagery.length < 1) check('imagery is a non-empty array', false);
  else c.imagery.forEach((img, i) => {
    for (const k of ['source', 'rights', 'crop', 'localFile', 'loadEvidence', 'role', 'assetType', 'subject', 'purpose'])
      check(`imagery[${i}].${k} present`, nonEmptyString(img?.[k]));
    check(`imagery[${i}] declares kind (photo | illustration | svg)`,
      ['photo', 'illustration', 'svg'].includes(img?.kind), `kind=${img?.kind ?? 'missing'}`);
    const local = img?.localFile;
    check(`imagery[${i}] local path is not a URL`,
      typeof local === 'string' && !local.startsWith('http://') && !local.startsWith('https://') && !local.startsWith('//'));
    if (nonEmptyString(local)) {
      const ex = assetExistsV21(local);
      check(`imagery[${i}] file exists`, ex === true,
        ex === true ? '' : ex === null ? 'NOT VERIFIED — no assets manifest and binary assets cannot be checked without a site dir' : `missing: ${local}`);
    }
  });

  // --- interactions (v1.2 branch + optional v2 role) ---
  if (!Array.isArray(c.interactions) || c.interactions.length < 1) check('interactions is a non-empty array', false);
  else c.interactions.forEach((it, i) => check(`interactions[${i}] (${it?.name ?? '?'}) has purpose + expectedBehaviour + reducedMotion`,
    isPlainObject(it) && nonEmptyString(it.name) && nonEmptyString(it.purpose, 3) && nonEmptyString(it.expectedBehaviour, 3) && nonEmptyString(it.reducedMotion)));

  // --- ban list + anti-default (v1.2 branch) ---
  check('banList is a non-empty array', Array.isArray(c.banList) && c.banList.length >= 1);
  if (isPlainObject(c.antiDefault)) {
    check('antiDefault.genericDefault present (>= 10 chars)', nonEmptyString(c.antiDefault.genericDefault, 10));
    check('antiDefault.whatChanged present (>= 10 chars)', nonEmptyString(c.antiDefault.whatChanged, 10));
  } else check('antiDefault is an object', false);

  // --- stance (v2 branch, kept) ---
  check('v2.1 stance is complete',
    isPlainObject(c.stance) && nonEmptyString(c.stance.sourceTruth, 10)
    && ['USER-PROVIDED', 'VERIFIED', 'INFERRED'].includes(c.stance.sourceTruthEvidence)
    && nonEmptyString(c.stance.for, 5) && nonEmptyString(c.stance.against, 5));
  if (isPlainObject(c.stance) && c.stance.sourceTruthEvidence === 'INFERRED')
    console.log('NOTE  stance.sourceTruthEvidence is INFERRED — the stance is a reconstruction; the operator confirms or replaces it at the next verdict.');

  // --- operator approval (v1.2 branch) ---
  if (!isPlainObject(c.operatorApproval)) check('operatorApproval is an object', false);
  else {
    check('operatorApproval.by present', nonEmptyString(c.operatorApproval.by));
    check('operatorApproval.date is YYYY-MM-DD', /^\d{4}-\d{2}-\d{2}$/.test(c.operatorApproval.date ?? ''));
    check('operatorApproval.version present', nonEmptyString(c.operatorApproval.version));
  }

  // --- major decisions (v2 branch, kept) ---
  check('has 3–5 major decisions', Array.isArray(c.majorDecisions) && c.majorDecisions.length >= 3 && c.majorDecisions.length <= 5);
  if (Array.isArray(c.majorDecisions)) c.majorDecisions.forEach((d, i) => {
    for (const k of ['decision', 'rejectedAlternative', 'reasonClass', 'reason', 'cost', 'mitigation'])
      check(`decision[${i}].${k} present`, nonEmptyString(d?.[k], 5));
    check(`decision[${i}] reason class recognised`, ['timeless', 'trend', 'original', 'novel'].includes(d?.reasonClass));
  });

  // --- precommitment predictions (v2 branch, kept) — shape only; the CLAIM
  // is verified after the build (rendered QA / stranger tests), never by
  // this script. ---
  check('has 2–3 pre-render predictions', Array.isArray(c.precommitmentPredictions) && c.precommitmentPredictions.length >= 2 && c.precommitmentPredictions.length <= 3);
  if (Array.isArray(c.precommitmentPredictions)) c.precommitmentPredictions.forEach((p, i) => {
    check(`prediction[${i}] has dimension, claim, viewport and passSignal`,
      isPlainObject(p) && ['dimension', 'claim', 'viewport', 'passSignal'].every((k) => nonEmptyString(p[k], 5)));
    check(`prediction[${i}] dimension recognised`, ['perception', 'comprehension', 'responsive'].includes(p?.dimension));
    // v2.1 NEW: the passSignal must STATE a verification status. The script
    // cannot check whether the claim is true — only that the status is not
    // left silent. A false VERIFIED claim is caught by the QA report, not here.
    check(`prediction[${i}] passSignal states a verification status (VERIFIED / NOT VERIFIED)`,
      typeof p?.passSignal === 'string' && /VERIFIED/i.test(p.passSignal),
      typeof p?.passSignal === 'string' && !/VERIFIED/i.test(p.passSignal) ? 'no status stated — a prediction must say VERIFIED or NOT VERIFIED' : '');
  });
}

// Visual Contract v2.2: validateV2_1 plus the owner decision of 2026-12-02
// ("bebas pakai CDN apa aja asal ada fallback" — any CDN allowed, as long
// as it has a fallback). The local-only / zero-external-requests rule is
// superseded: motion.files entries and hero.visualAssetPath may be CDN
// URLs when declared in external.dependencies (kind js / image), and the
// new `external` section checks every declared dependency has a verifiable
// fallback, every external URL in the built page is declared, and no
// declaration is a phantom. The v1.2 / v2 / v2.1 branches are untouched.
// Design: DESIGN-v22.md (archive/docs/v2.2/validator-design.md in the repo).
// Fase 14 (QA_MAP §2a): rebuilt 2026-12-12 — framing/maxElements/word-cap/
// unknown-field gates DELETEd, prose/families/evidence/MajorDecisions/
// Predictions/visualIdea DEMOTEd to warnings; see the per-site notes.
function validateV2_2(c) {
  const REQUIRED_V22 = ['thesis', 'feeling', 'visitorJob', 'primaryAction', 'mustNotDo',
    'hardestConstraint', 'palette', 'type', 'hero', 'sections', 'spacing',
    'imagery', 'interactions', 'banList', 'antiDefault', 'aestheticRisk',
    'operatorApproval', 'text', 'motion',
    'schemaVersion', 'project', 'brief',
    'stance', 'loadBearingIdea', 'majorDecisions', 'precommitmentPredictions', 'external'];
  // Fase 24 (D1): `signatureElement` is OPTIONAL now — removed from
  // REQUIRED_V22 (the hard "field present" check). Its authority ("one
  // thing the visitor remembers") moved to `moment` (deal) /
  // `motion.signature` (declaration). It stays a KNOWN top-level field
  // (no "unknown field" warning when present) and a missing/short value
  // is still a warning below (Fase 14 prose demotion pattern), never a fail.

  // The site sits beside the contract (index.html + motion files + images).
  // pageSrc is read once: the anchor checks (H8/H9) and the reduced-motion
  // guard (M10) both need the built page.
  const siteDir = dirname(resolve(contractPath));
  const pagePath = join(siteDir, 'index.html');
  let pageSrc = '';
  let pageFound = false;
  try { pageSrc = readFileSync(pagePath, 'utf8'); pageFound = true; } catch { /* reported by the checks that need the page */ }

  // Binary-asset existence, honest by construction (design §4). Returns true
  // (verified present), false (verified missing) or null (NOT VERIFIED).
  // - With --assets-manifest: the manifest ({filename: bytes} from a repo
  //   tree listing) is the evidence — this is how a contract is validated
  //   when its images cannot be fetched (the GitHub connector is UTF-8-only).
  // - Without a manifest, in a real checkout (index.html present): the file
  //   is checked on disk, and must be real (size > 0) — a zero-byte or
  //   placeholder image never satisfies the check.
  // - Without a manifest and without a site dir (a bare contract fetched
  //   without its images): NOT VERIFIED, never a silent pass and never a
  //   false "missing" — the run simply cannot tell.
  // Text assets are always checked on disk with existsSync, exactly as the
  // v1.2 branch does (motion files, index.html).
  const BINARY_RE = /\.(jpg|jpeg|png|gif|webp|avif)$/i;
  function assetExistsV22(localFile) {
    const base = localFile.split('/').pop();
    if (BINARY_RE.test(base)) {
      if (assetsManifest) return typeof assetsManifest[base] === 'number' && assetsManifest[base] > 0;
      if (pageFound) {
        try { return statSync(join(siteDir, localFile)).size > 0; } catch { return false; }
      }
      return null;
    }
    return existsSync(join(siteDir, localFile));
  }

  // --- shape / version ---
  for (const f of REQUIRED_V22) check(`field present: ${f}`, f in c);
  // v2.3 (THIS FILE ONLY): a 2.3 contract carries two new top-level fields
  // (proof, rhythm) that v2.2 does not know. They are known here — not
  // unexpected — because validateV2_2 is the base layer for 2.3 contracts;
  // validateV2_3 owns their content checks. A v2.2 contract has neither
  // field, so this tolerance changes nothing for it.
  // v2.4 (THIS FILE ONLY): a 2.4 contract carries two more new top-level
  // fields (patterns, colorRoles) that v2.2/v2.3 do not know. They are known
  // here — not unexpected — because validateV2_2 is the base layer for 2.4
  // contracts too; validateV2_4 owns their content checks.
  // v2.5 (THIS FILE ONLY): a 2.5 contract carries no new TOP-LEVEL fields —
  // every v2.5 field lives inside motion, which the base layer already
  // owns — so no top-level tolerance is needed for 2.5. Only the version
  // check below is widened.
  // v2.6 (THIS FILE ONLY): a 2.6 contract carries no new TOP-LEVEL fields —
  // every v2.6 field lives inside motion, so no top-level tolerance is
  // needed for 2.6. Only the version check below is widened.
  // v2.7 (THIS FILE ONLY): a 2.7 contract may carry one OPTIONAL top-level
  // field (resources) that v2.2-v2.6 do not know. It is known here — not
  // unexpected — because validateV2_2 is the base layer for 2.7 contracts
  // too; validateV2_7 owns its content checks, and the structural validator
  // (src/compiler/validate-contract.mjs) owns registry existence +
  // license-verified status. A contract without resources is unaffected.
  // Fase 12: `scaffold` is a second OPTIONAL v2.7 top-level field
  // (monument | proof-first | narrative); validateV2_7 owns its value
  // check. Fase 24 (D10): there is NO silent default — the old comment
  // "Absent = monument, the historic shape" was stale: since Fase 14
  // (C-01) a missing/unknown scaffold FAILS the build loudly in
  // scaffoldFor(), it never silently renders monument. This validator
  // stays silent on absence (the loud failure lives at compile time).
  const V23_TOP_LEVEL = ['proof', 'rhythm'];
  const V24_TOP_LEVEL = ['patterns', 'colorRoles'];
  const V27_TOP_LEVEL = ['resources', 'scaffold', 'siteKind'];
  // Fase 24 (D1): `signatureElement` is a known OPTIONAL top-level field.
  const V22_OPTIONAL_TOP_LEVEL = ['signatureElement'];
  // Fase 14 (QA_MAP §2a): DELETE the "no unexpected top-level field" hard
  // gate — an unknown field is an extension, not a defect. Unknown fields
  // are now a warning ("field baru, belum dikenali validator").
  for (const k of Object.keys(c)) {
    if (!(REQUIRED_V22.includes(k) || V22_OPTIONAL_TOP_LEVEL.includes(k) || V23_TOP_LEVEL.includes(k) || V24_TOP_LEVEL.includes(k) || V27_TOP_LEVEL.includes(k))) {
      warn(`unknown top-level field (extension, not a failure): ${k}`, 'field baru, belum dikenali validator');
    }
  }
  // v2.4 (THIS FILE ONLY — the frozen v2.3 validator keeps "2.2 or 2.3"):
  // validateV2_2 is the base layer for a 2.4 contract too (the dispatcher
  // runs validateV2_2 + validateV2_3 + validateV2_4 for schemaVersion 2.4),
  // so it must accept 2.4 here. A 2.4 contract that fails a delta is still
  // a v2.4 FAIL; the version gate that distinguishes 2.2/2.3 from 2.4 lives
  // in the dispatcher, not in this check.
  // v2.5 (THIS FILE ONLY — the frozen v2.4 validator keeps "2.2, 2.3 or
  // 2.4"): validateV2_2 is the base layer for a 2.5 contract too (the
  // dispatcher runs validateV2_2 + validateV2_3 + validateV2_4 +
  // validateV2_5 for schemaVersion 2.5), so it must accept 2.5 here.
  // v2.6 (THIS FILE ONLY — the frozen v2.5 validator keeps "2.2, 2.3, 2.4
  // or 2.5"): validateV2_2 is the base layer for a 2.6 contract too (the
  // dispatcher runs validateV2_2 + validateV2_3 + validateV2_4 +
  // validateV2_5 + validateV2_6 for schemaVersion 2.6), so it must accept
  // 2.6 here.
  check('schemaVersion is 2.2 through 2.7 (v2.7 runs on the v2.2 base layer)', c.schemaVersion === 2.2 || c.schemaVersion === 2.3 || c.schemaVersion === 2.4 || c.schemaVersion === 2.5 || c.schemaVersion === 2.6 || c.schemaVersion === 2.7, `schemaVersion=${c.schemaVersion}`);
  // The one relocation: a top-level cta is a v1.2 leftover and fails loudly,
  // so a half-migrated contract can never pass as v2.2.
  check('no top-level cta object (CTA lives at hero.primaryCTA in v2.2)',
    !('cta' in c), 'cta' in c ? 'migrate cta.primary -> hero.primaryCTA.label, cta.placement -> hero.primaryCTA.placement' : 'CTA is at hero.primaryCTA');

  // --- one-line fields (v1.2 branch) ---
  // Fase 14 (QA_MAP §2a): prose minimum lengths (3/5/10 chars) are DEMOTED
  // to warnings — "arah terlalu pendek untuk dinilai", not a fail.
  if (!nonEmptyString(c.thesis, 10)) warn('thesis is one sentence (>= 10 chars)', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.feeling, 3)) warn('feeling present', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.visitorJob, 3)) warn('visitorJob present', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.primaryAction, 3)) warn('primaryAction present', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.mustNotDo, 3)) warn('mustNotDo present', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.hardestConstraint, 3)) warn('hardestConstraint present', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.aestheticRisk, 10)) warn('aestheticRisk is one justified risk (>= 10 chars)', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.signatureElement, 5)) warn('signatureElement present (>= 5 chars)', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.project)) warn('project present', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.brief)) warn('brief present', 'arah terlalu pendek untuk dinilai');
  if (!nonEmptyString(c.loadBearingIdea, 10)) warn('loadBearingIdea present (>= 10 chars)', 'arah terlalu pendek untuk dinilai');

  // --- palette: tokens + contrast RECOMPUTED (v2-style, 3 checks per pair) ---
  // NOTE: this follows the draft, not the v1.2 branch's 8-checks-per-pair
  // shape. The authority is identical — claimed vs recomputed (±0.05),
  // recomputed vs threshold, pass flag vs threshold — and the check count
  // stays comparable to the v2.2 branch (238 checks; v2.2 adds the external section). The v1.2
  // branch's per-hex / per-size presence checks are folded into the single
  // "ratio recomputable" gate below: a pair with no hex or no size fails
  // there instead of passing silently.
  if (!isPlainObject(c.palette)) {
    check('palette is an object', false);
  } else {
    const tokens = c.palette.tokens;
    check('palette.tokens is an array of >= 2', Array.isArray(tokens) && tokens.length >= 2);
    if (Array.isArray(tokens)) {
      tokens.forEach((t, i) => check(`palette.tokens[${i}] has name + role + valid hex`,
        isPlainObject(t) && nonEmptyString(t.name) && nonEmptyString(t.role) && HEX_RE.test(t.hex ?? '')));
      const hexes = tokens.map((t) => t?.hex).filter(Boolean);
      check('palette.tokens hexes are unique', new Set(hexes.map((h) => h.toLowerCase())).size === hexes.length);
    }
    const contrast = c.palette.contrast;
    check('palette.contrast is a non-empty array', Array.isArray(contrast) && contrast.length >= 1);
    if (Array.isArray(contrast)) {
      contrast.forEach((pair, i) => {
        const label = `palette.contrast[${i}]`;
        const textHex = normaliseHex(pair?.text);
        const rendered = normaliseHex(pair?.backgroundAsRendered);
        const sizeKind = typeof pair?.size === 'string' && pair.size.startsWith('large') ? 'large'
          : typeof pair?.size === 'string' && pair.size.startsWith('normal') ? 'normal' : null;
        if (!(rendered && textHex && sizeKind)) { check(`${label}: ratio recomputable`, false); return; }
        const computed = contrastRatio(textHex, rendered);
        const raw = contrastRatioRaw(textHex, rendered);
        const threshold = sizeKind === 'large' ? 3 : 4.5;
        check(`${label}: claimed ratio ${pair.ratio} matches recomputed ${computed}`,
          Math.abs(computed - (pair.ratio ?? NaN)) <= 0.05, `recomputed ${computed}:1`);
        check(`${label}: ratio ${computed}:1 >= ${threshold}:1 (${sizeKind})`, raw >= threshold,
          raw >= threshold ? '' : `unrounded ${raw.toFixed(5)}:1 is below WCAG AA for ${sizeKind} text`);
        check(`${label}: pass flag matches the threshold`, pair.pass === (raw >= threshold));
      });
    }
    // Design P4 (not in the draft): palette.contrastNote is optional, but
    // if present it must be a non-empty string — it legitimises the note
    // the Roda Pagi contract already carries.
    check('palette.contrastNote, if present, is a non-empty string',
      !('contrastNote' in c.palette) || nonEmptyString(c.palette.contrastNote),
      'contrastNote' in c.palette ? 'contrastNote present' : 'no contrastNote — optional');
  }

  // --- type (v1.2 branch) ---
  if (!isPlainObject(c.type)) check('type is an object', false);
  else {
    // Fase 14 (QA_MAP §2a): type families 1–2 DEMOTED to a warning — a
    // 3-family design (display+serif+mono) may be harmonious; the cap was taste.
    if (!(Array.isArray(c.type.families) && c.type.families.length >= 1 && c.type.families.length <= 2)) warn('type.families has 1–2 families', `${Array.isArray(c.type.families) ? c.type.families.length : 0} families declared`);
    check('type.bodyMinPx >= 15', typeof c.type.bodyMinPx === 'number' && c.type.bodyMinPx >= 15);
    check('type.labelMinPx >= 11', typeof c.type.labelMinPx === 'number' && c.type.labelMinPx >= 11);
    check('type.scale is valid', isPlainObject(c.type.scale) && c.type.scale.basePx > 0 && c.type.scale.ratio > 1);
  }

  // --- hero: v1.2 gates (restored) + v2 asset fields + canonical CTA (v2.2) ---
  if (!isPlainObject(c.hero)) check('hero is an object', false);
  else {
    const h = c.hero;
    // Fase 14 (QA_MAP §2a): DELETE the hero.framing closed enum (738) —
    // framing is declared freely; a 6th framing (video-led, map-led) is not
    // a defect. (HERO_FRAMINGS stays: the frozen v2 / v2.1 branches use it.)
    check('hero.desktopComposition present (>= 10 chars)', nonEmptyString(h.desktopComposition, 10));
    check('hero.mobileComposition present and independent (>= 10 chars)', nonEmptyString(h.mobileComposition, 10));
    // Fase 14 (QA_MAP §2a): DELETE "hero mobile ≠ desktop" (741) — a mobile
    // layout that stacks the desktop composition is legitimate.
    // Fase 14 (QA_MAP §2a): hero evidence 10–140 chars DEMOTED to a
    // warning — evidence too short/long is noted, not failed.
    if (!(typeof h.evidence === 'string' && h.evidence.trim().length >= 10 && h.evidence.trim().length <= 140)) {
      warn('hero.evidence is short evidence text below the hero (10–140 chars)',
        typeof h.evidence === 'string' ? `"${h.evidence}"` : 'missing');
    }
    check('hero.visualSubject states what the hero visual depicts (>= 3 chars)', nonEmptyString(h.visualSubject, 3));
    // Fase 14 (QA_MAP §2a): DELETE hero.maxElements (753) — the crowding
    // budget (1–10 / 1–20 perceived elements) is a Roda Pagi element budget,
    // not a quality gate. A hero declaring many elements is judged from
    // the render, not from a cap.
    for (const k of ['visualAssetPath', 'visualAssetType', 'visualAssetPurpose'])
      check(`hero.${k} is non-empty`, nonEmptyString(h[k], k === 'visualAssetPath' ? 1 : 3));
    const ap = h.visualAssetPath;
    const apIsUrl = typeof ap === 'string' && (/^https?:\/\//i.test(ap) || ap.startsWith('//'));
    if (apIsUrl) {
      // v2.2: a CDN hero asset is allowed ONLY when declared in
      // external.dependencies with kind image (its local-file fallback is
      // enforced by the external section below, not here).
      const declared = Array.isArray(c.external?.dependencies)
        && c.external.dependencies.some((d) => d?.url === ap && d?.kind === 'image');
      check('hero.visualAssetPath is a CDN URL declared in external.dependencies (kind image)', declared, `"${ap}"`);
    } else {
      check('hero.visualAssetPath is a local path (no URL)',
        typeof ap === 'string' && !/^https?:\/\//i.test(ap) && !ap.startsWith('//'));
      if (nonEmptyString(ap)) {
        const ex = assetExistsV22(ap);
        check('hero.visualAssetPath file exists', ex === true,
          ex === true ? '' : ex === null ? 'NOT VERIFIED — no assets manifest and binary assets cannot be checked without a site dir' : `missing: ${ap}`);
      }
    }
    // Canonical CTA (v2.2): label + destination + expectedResult + placement.
    const pcta = h.primaryCTA;
    check('hero.primaryCTA is complete (label + destination + expectedResult + placement)',
      isPlainObject(pcta) && ['label', 'destination', 'expectedResult', 'placement'].every((k) => nonEmptyString(pcta[k], 3)),
      isPlainObject(pcta) ? `"${pcta.label ?? '?'}" -> ${pcta.destination ?? '?'}` : 'missing');
    if (isPlainObject(pcta) && nonEmptyString(pcta.destination)) {
      if (pcta.destination.startsWith('#')) {
        const id = pcta.destination.slice(1);
        check(`hero.primaryCTA.destination #${id} exists in the built page`,
          pageSrc.includes(`id="${id}"`), pageSrc ? `id="${id}" ${pageSrc.includes(`id="${id}"`) ? 'found' : 'NOT FOUND in index.html'}` : 'index.html not found');
      } else {
        check('hero.primaryCTA.destination is an anchor or URL', /^https?:\/\//i.test(pcta.destination) || pcta.destination.startsWith('/'));
      }
    }
    if (h.secondaryCTA !== undefined) {
      check('hero.secondaryCTA has label + destination',
        isPlainObject(h.secondaryCTA) && nonEmptyString(h.secondaryCTA.label, 3) && nonEmptyString(h.secondaryCTA.destination));
      if (isPlainObject(h.secondaryCTA) && h.secondaryCTA.destination?.startsWith('#')) {
        const id = h.secondaryCTA.destination.slice(1);
        check(`hero.secondaryCTA.destination #${id} exists in the built page`, pageSrc.includes(`id="${id}"`));
      }
    }
  }

  // --- text discipline (v1.2 branch, restored) ---
  // Fase 14 (QA_MAP §2a): DELETE text.maxWordsPerSection (801) — a word cap
  // per section is not a readability measure. The text object itself stays
  // required: a missing text block still fails once.
  if (!isPlainObject(c.text)) check('text is an object', false);

  // --- motion budget (v1.2 branch, restored — incl. the parallax rules) ---
  // Fase 14 (QA_MAP §2a): MOTION_LIBS_V22 deleted with the library enum below — any library is legitimate.
  if (!isPlainObject(c.motion)) check('motion is an object', false);
  else {
    const m = c.motion;
    // Fase 14 (QA_MAP §2a): DELETE the motion.library closed enum — any
    // library is legitimate (Three.js, Motion One, raw WebGL, ...); what is
    // gated is that a library is DECLARED and its files exist (the
    // motion.files checks below, KEPT).
    check('motion.library is declared (any library)', nonEmptyString(m.library),
      `library=${m.library ?? 'missing'}`);
    check('motion.files is an array', Array.isArray(m.files));
    if (Array.isArray(m.files)) m.files.forEach((f, i) => {
      const isUrl = typeof f === 'string' && (/^https?:\/\//i.test(f) || f.startsWith('//'));
      if (isUrl) {
        // v2.2 (owner decision 2026-12-02): a CDN motion file is allowed
        // ONLY when declared in external.dependencies with kind js.
        const declared = Array.isArray(c.external?.dependencies)
          && c.external.dependencies.some((d) => d?.url === f && d?.kind === 'js');
        check(`motion.files[${i}] is a CDN URL declared in external.dependencies (kind js)`, declared, `"${f}"`);
      } else {
        check(`motion.files[${i}] is a local path (no CDN URL)`, nonEmptyString(f) && !isUrl);
        if (nonEmptyString(f) && !isUrl) check(`motion.files[${i}] exists on disk`, existsSync(join(siteDir, f)));
      }
    });
    check('motion.heroLoadInMs is an integer 0–1200', Number.isInteger(m.heroLoadInMs) && m.heroLoadInMs >= 0 && m.heroLoadInMs <= 1200);
    check('motion.revealCount is an integer >= 0', Number.isInteger(m.revealCount) && m.revealCount >= 0);
    check('motion.parallaxPct is an integer 0–10', Number.isInteger(m.parallaxPct) && m.parallaxPct >= 0 && m.parallaxPct <= 10);
    check('motion.parallaxCentred is true when parallaxPct > 0', m.parallaxPct === 0 || m.parallaxCentred === true);
    check('motion.parallaxOversizePct covers the drift (oversizePct >= parallaxPct)',
      Number.isInteger(m.parallaxOversizePct) && m.parallaxOversizePct >= 0 && m.parallaxOversizePct >= (m.parallaxPct ?? 0));
    check('motion.reducedMotion is true', m.reducedMotion === true);
    if (m.library === 'none') check('motion.library "none" means no motion declared',
      (Array.isArray(m.files) && m.files.length === 0) && m.heroLoadInMs === 0 && m.revealCount === 0 && m.parallaxPct === 0);
    check('built index.html contains a prefers-reduced-motion guard', pageSrc.includes('prefers-reduced-motion'),
      pageSrc ? 'guard present' : `index.html not found (${pagePath})`);
  }

  // --- sections (v1.2 branch: distinct visual ideas) ---
  if (!Array.isArray(c.sections) || c.sections.length < 1) check('sections is a non-empty array', false);
  else {
    c.sections.forEach((s, i) => check(`sections[${i}] (${s?.name ?? '?'}) has a named visualIdea`,
      isPlainObject(s) && nonEmptyString(s.name) && nonEmptyString(s.purpose, 3) && nonEmptyString(s.visualIdea, 5)));
    const ideas = c.sections.map((s) => (s?.visualIdea ?? '').trim().toLowerCase()).filter(Boolean);
    // Fase 14 (QA_MAP §2a): visualIdea distinct DEMOTED to a warning —
    // deliberate repetition as rhythm (e.g. two galleries) is legitimate.
    if (new Set(ideas).size !== ideas.length) warn('sections visualIdea values are all distinct (no monotony)', 'two sections share a visual idea');
  }

  // --- spacing (v1.2 branch) ---
  if (!isPlainObject(c.spacing)) check('spacing is an object', false);
  else {
    check('spacing.minSideGutterPx >= 16', typeof c.spacing.minSideGutterPx === 'number' && c.spacing.minSideGutterPx >= 16);
    check('spacing.maxLineLengthChars is 1–90', typeof c.spacing.maxLineLengthChars === 'number' && c.spacing.maxLineLengthChars > 0 && c.spacing.maxLineLengthChars <= 90);
  }

  // --- imagery: v1.2 kind + v2 role/assetType/subject/purpose (v2.2 union) ---
  if (!Array.isArray(c.imagery) || c.imagery.length < 1) check('imagery is a non-empty array', false);
  else c.imagery.forEach((img, i) => {
    for (const k of ['source', 'rights', 'crop', 'localFile', 'loadEvidence', 'role', 'assetType', 'subject', 'purpose'])
      check(`imagery[${i}].${k} present`, nonEmptyString(img?.[k]));
    check(`imagery[${i}] declares kind (photo | illustration | svg)`,
      ['photo', 'illustration', 'svg'].includes(img?.kind), `kind=${img?.kind ?? 'missing'}`);
    const local = img?.localFile;
    check(`imagery[${i}] local path is not a URL`,
      typeof local === 'string' && !local.startsWith('http://') && !local.startsWith('https://') && !local.startsWith('//'));
    if (nonEmptyString(local)) {
      const ex = assetExistsV22(local);
      check(`imagery[${i}] file exists`, ex === true,
        ex === true ? '' : ex === null ? 'NOT VERIFIED — no assets manifest and binary assets cannot be checked without a site dir' : `missing: ${local}`);
    }
  });

  // --- interactions (v1.2 branch + optional v2 role) ---
  if (!Array.isArray(c.interactions) || c.interactions.length < 1) check('interactions is a non-empty array', false);
  else c.interactions.forEach((it, i) => check(`interactions[${i}] (${it?.name ?? '?'}) has purpose + expectedBehaviour + reducedMotion`,
    isPlainObject(it) && nonEmptyString(it.name) && nonEmptyString(it.purpose, 3) && nonEmptyString(it.expectedBehaviour, 3) && nonEmptyString(it.reducedMotion)));

  // --- ban list + anti-default (v1.2 branch) ---
  check('banList is a non-empty array', Array.isArray(c.banList) && c.banList.length >= 1);
  if (isPlainObject(c.antiDefault)) {
    // Fase 14 (QA_MAP §2a): antiDefault prose minima (≥10) DEMOTED to
    // warnings — recording the anti-default intent is process, not a fail.
    if (!nonEmptyString(c.antiDefault.genericDefault, 10)) warn('antiDefault.genericDefault present (>= 10 chars)', 'genericDefault too short to judge');
    if (!nonEmptyString(c.antiDefault.whatChanged, 10)) warn('antiDefault.whatChanged present (>= 10 chars)', 'whatChanged too short to judge');
  } else check('antiDefault is an object', false);

  // --- stance (v2 branch, kept) ---
  check('v2.2 stance is complete',
    isPlainObject(c.stance) && nonEmptyString(c.stance.sourceTruth, 10)
    && ['USER-PROVIDED', 'VERIFIED', 'INFERRED'].includes(c.stance.sourceTruthEvidence)
    && nonEmptyString(c.stance.for, 5) && nonEmptyString(c.stance.against, 5));
  if (isPlainObject(c.stance) && c.stance.sourceTruthEvidence === 'INFERRED')
    console.log('NOTE  stance.sourceTruthEvidence is INFERRED — the stance is a reconstruction; the operator confirms or replaces it at the next verdict.');

  // --- operator approval (v1.2 branch) ---
  if (!isPlainObject(c.operatorApproval)) check('operatorApproval is an object', false);
  else {
    check('operatorApproval.by present', nonEmptyString(c.operatorApproval.by));
    check('operatorApproval.date is YYYY-MM-DD', /^\d{4}-\d{2}-\d{2}$/.test(c.operatorApproval.date ?? ''));
    check('operatorApproval.version present', nonEmptyString(c.operatorApproval.version));
  }

  // --- major decisions (v2 branch, kept) ---
  // Fase 14 (QA_MAP §2a): MajorDecisions 3–5 DEMOTED to a warning —
  // "kurang dari 3 keputusan tercatat" is noted, not failed. The
  // per-decision format checks below stay hard gates.
  if (!(Array.isArray(c.majorDecisions) && c.majorDecisions.length >= 3 && c.majorDecisions.length <= 5)) warn('has 3–5 major decisions', `${Array.isArray(c.majorDecisions) ? c.majorDecisions.length : 0} major decision(s) recorded`);
  if (Array.isArray(c.majorDecisions)) c.majorDecisions.forEach((d, i) => {
    for (const k of ['decision', 'rejectedAlternative', 'reasonClass', 'reason', 'cost', 'mitigation'])
      check(`decision[${i}].${k} present`, nonEmptyString(d?.[k], 5));
    check(`decision[${i}] reason class recognised`, ['timeless', 'trend', 'original', 'novel'].includes(d?.reasonClass));
  });

  // --- precommitment predictions (v2 branch, kept) — shape only; the CLAIM
  // is verified after the build (rendered QA / stranger tests), never by
  // this script. ---
  // Fase 14 (QA_MAP §2a): Predictions 2–3 DEMOTED to a warning — the count
  // is process, not quality. The per-prediction format checks below stay
  // hard gates.
  if (!(Array.isArray(c.precommitmentPredictions) && c.precommitmentPredictions.length >= 2 && c.precommitmentPredictions.length <= 3)) warn('has 2–3 pre-render predictions', `${Array.isArray(c.precommitmentPredictions) ? c.precommitmentPredictions.length : 0} pre-render prediction(s) recorded`);
  if (Array.isArray(c.precommitmentPredictions)) c.precommitmentPredictions.forEach((p, i) => {
    check(`prediction[${i}] has dimension, claim, viewport and passSignal`,
      isPlainObject(p) && ['dimension', 'claim', 'viewport', 'passSignal'].every((k) => nonEmptyString(p[k], 5)));
    check(`prediction[${i}] dimension recognised`, ['perception', 'comprehension', 'responsive'].includes(p?.dimension));
    // v2.2 NEW: the passSignal must STATE a verification status. The script
    // cannot check whether the claim is true — only that the status is not
    // left silent. A false VERIFIED claim is caught by the QA report, not here.
    check(`prediction[${i}] passSignal states a verification status (VERIFIED / NOT VERIFIED)`,
      typeof p?.passSignal === 'string' && /VERIFIED/i.test(p.passSignal),
      typeof p?.passSignal === 'string' && !/VERIFIED/i.test(p.passSignal) ? 'no status stated — a prediction must say VERIFIED or NOT VERIFIED' : '');
  });

  // --- external dependencies (v2.2, owner decision 2026-12-02) ---
  // Any CDN/host is allowed, but EVERY external dependency must be declared
  // in `external.dependencies` with a verifiable fallback. Undeclared
  // externals, phantom declarations, and declarations without a working
  // fallback all fail. The validator owns the declaration <-> page match;
  // the blocked-external render (qa-site.mjs) proves the fallback works
  // when the CDN actually dies.
  const GENERIC_FAMILIES = ['serif', 'sans-serif', 'monospace', 'system-ui', 'cursive', 'fantasy'];
  // Fase 15C (merge, WDG PERF-05): kind 'preconnect' — origin yang dihubungi
  // lebih awal lewat <link rel="preconnect">, bukan resource yang dimuat.
  // Satu-satunya fallback yang masuk akal: degrades-gracefully (bila origin
  // tidak terjangkau, browser mengabaikan preconnect dan font tetap dimuat
  // lewat stylesheet; tidak ada file lokal yang bisa menggantikannya).
  const EXTERNAL_KINDS = ['js', 'font', 'css', 'image', 'other', 'preconnect', 'font-file'];
  const FALLBACK_KINDS = ['local-file', 'system-font', 'degrades-gracefully'];
  // Which fallback kind each dependency kind allows (design table,
  // §Fallback kinds). A js dependency with a system-font fallback is not
  // a fallback.
  const FALLBACK_FITS = { js: ['local-file'], css: ['local-file'], image: ['local-file'], font: ['system-font'], 'font-file': ['degrades-gracefully', 'system-font'], other: ['degrades-gracefully'], preconnect: ['degrades-gracefully'] };
  const ext = c.external;
  const deps = isPlainObject(ext) ? ext.dependencies : undefined;
  const depsArr = Array.isArray(deps) ? deps : [];
  check('external is an object', isPlainObject(ext));
  check('external.dependencies is an array', Array.isArray(deps));
  const depUrls = depsArr.map((d) => (typeof d?.url === 'string' ? d.url : ''));
  check('external.dependencies has no duplicate URLs',
    Array.isArray(deps) && new Set(depUrls).size === depUrls.length,
    Array.isArray(deps)
      ? `${depUrls.length} dependencies, ${new Set(depUrls).size} distinct URLs`
      : 'external.dependencies is not an array');
  // Derive the family name a font dependency loads, so the page-CSS check
  // below knows what to look for: the family= query param when present,
  // else a family name the purpose names that the page actually declares.
  function externalFontFamily(d) {
    const url = typeof d?.url === 'string' ? d.url : '';
    const m = url.match(/[?&]family=([^&#:+]+)/);
    if (m) { try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch { return m[1]; } }
    if (typeof d?.purpose === 'string') {
      const declared = [...pageSrc.matchAll(/font-family\s*:\s*([^;{}]+)/gi)]
        .flatMap((mm) => mm[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')));
      return declared.find((f) => f && d.purpose.toLowerCase().includes(f.toLowerCase())) ?? null;
    }
    return null;
  }
  function regexEscape(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  depsArr.forEach((d, i) => {
    const label = `external.dependencies[${i}]`;
    const url = d?.url;
    check(`${label}.url is an https:// or // URL`,
      typeof url === 'string' && (/^https:\/\//i.test(url) || url.startsWith('//')),
      typeof url === 'string' ? `"${url}"` : 'missing');
    check(`${label}.kind is js|font|css|image|other|preconnect|font-file`,
      EXTERNAL_KINDS.includes(d?.kind), `kind=${d?.kind ?? 'missing'}`);
    check(`${label}.purpose present`, nonEmptyString(d?.purpose, 3));
    const fb = d?.fallback;
    check(`${label}.fallback is an object`, isPlainObject(fb));
    check(`${label}.fallback.kind valid`,
      FALLBACK_KINDS.includes(fb?.kind), `fallback.kind=${fb?.kind ?? 'missing'}`);
    check(`${label}.fallback.detail present`, nonEmptyString(fb?.detail, 3));
    check(`${label}.fallback.localPath required when fallback.kind is local-file`,
      fb?.kind !== 'local-file' || nonEmptyString(fb?.localPath),
      fb?.kind === 'local-file' ? `localPath=${fb?.localPath ?? 'missing'}` : 'not a local-file fallback');
    if (isPlainObject(fb) && EXTERNAL_KINDS.includes(d?.kind)) {
      check(`${label}.fallback.kind fits kind ${d.kind}`,
        (FALLBACK_FITS[d.kind] ?? []).includes(fb.kind),
        `kind=${d.kind}, fallback.kind=${fb.kind} (allowed: ${(FALLBACK_FITS[d.kind] ?? []).join(' | ')})`);
    }
    if (fb?.kind === 'local-file' && ['js', 'css'].includes(d?.kind) && nonEmptyString(fb?.localPath)) {
      check(`${label}.fallback file exists on disk`, existsSync(join(siteDir, fb.localPath)), fb.localPath);
    }
    if (fb?.kind === 'local-file' && d?.kind === 'image' && nonEmptyString(fb?.localPath)) {
      const ex = assetExistsV22(fb.localPath);
      check(`${label}.fallback file exists on disk`, ex === true,
        ex === true ? '' : ex === null ? 'NOT VERIFIED — no assets manifest and binary assets cannot be checked without a site dir' : `missing: ${fb.localPath}`);
    }
    if (fb?.kind === 'local-file' && ['js', 'css'].includes(d?.kind) && nonEmptyString(fb?.localPath)) {
      const base = fb.localPath.split('/').pop();
      // A declared local file nobody loads is not a fallback: the page
      // must reference the file itself, guard on the missing global, or
      // load it from an onerror handler. (For js the basename also
      // appears in the CDN URL itself when the file keeps its name, so
      // this check is weak for same-named files — the blocked-external
      // render is the real proof.)
      const loadsFallback = pageSrc.includes(base)
        || /typeof\s+[A-Za-z_$][\w$]*\s*===?\s*['"]undefined['"]/.test(pageSrc)
        || /window\.[A-Za-z_$][\w$]*\s*===?\s*undefined/.test(pageSrc)
        || /onerror\s*=/.test(pageSrc);
      check(`${label}.page loads the fallback`, loadsFallback, `localPath=${fb.localPath}`);
    }
    if (fb?.kind === 'local-file' && d?.kind === 'image' && nonEmptyString(fb?.localPath)) {
      const base = fb.localPath.split('/').pop();
      const escBase = regexEscape(base);
      const hasOnerrorFallback = /onerror\s*=/.test(pageSrc) && pageSrc.includes(base);
      const hasLocalSrc = new RegExp(`<(?:img|source)[^>]*\\bsrc\\s*=\\s*["'][^"']*${escBase}["']`, 'i').test(pageSrc);
      check(`${label}.page has an onerror fallback or local src`, hasOnerrorFallback || hasLocalSrc, `localPath=${fb.localPath}`);
    }
    if (d?.kind === 'font' && fb?.kind === 'system-font') {
      const genericInDetail = GENERIC_FAMILIES.some((g) => typeof fb?.detail === 'string' && fb.detail.toLowerCase().includes(g));
      check(`${label}.fallback detail names a generic family`, genericInDetail,
        typeof fb?.detail === 'string' ? `"${fb.detail}"` : 'missing detail');
      const family = externalFontFamily(d);
      if (!family) {
        check(`${label}.page CSS has a generic fallback for that family`, false, 'cannot derive family name');
      } else {
        const re = new RegExp(`font-family\\s*:[^;{}]*['"]?${regexEscape(family)}['"]?[^;{}]*(?:sans-serif|serif|monospace|system-ui|cursive|fantasy)`, 'i');
        // Fase 15C (merge, F01): font-family is tokenised — body declares
        // font-family:var(--font-body) and the stack lives in :root.
        // Resolve the var() to its :root value before testing.
        let ok = re.test(pageSrc);
        if (!ok) {
          const varUse = [...pageSrc.matchAll(/font-family\s*:\s*var\(\s*(--[\w-]+)\s*\)/gi)];
          for (const vu of varUse) {
            const tokenRe = new RegExp(`${regexEscape(vu[1])}\\s*:\\s*([^;{}]+)`, 'i');
            const tm = pageSrc.match(tokenRe);
            if (tm) {
              const stackRe = new RegExp(`['"]?${regexEscape(family)}['"]?[^;{}]*(?:sans-serif|serif|monospace|system-ui|cursive|fantasy)`, 'i');
              if (stackRe.test(tm[1])) { ok = true; break; }
            }
          }
        }
        check(`${label}.page CSS has a generic fallback for that family`, ok, `family=${family}`);
      }
    }
    if (d?.kind === 'other' && fb?.kind === 'degrades-gracefully') {
      check(`${label}.fallback detail explains graceful degradation (>= 10 chars)`,
        typeof fb?.detail === 'string' && fb.detail.trim().length >= 10,
        'the blocked-external render (qa-site) is the proof — the validator cannot prove grace by text alone');
    }
  });
  // Every external URL the built page actually loads must be declared.
  // Resource loads only: a plain <a href> is navigation, not a dependency
  // the page loads — Roda Pagi's footer links to creativecommons.org, and
  // those links must not fail a fully-local build. (The design cites
  // qa-site's src|href text scan; that scan is blunt and also catches
  // anchors. Scoped here to resource-loading tags.)
  const RESOURCE_TAGS = ['script', 'link', 'img', 'source', 'video', 'audio', 'iframe', 'embed', 'object'];
  const pageExternalUrls = [...new Set([...pageSrc.matchAll(/<([A-Za-z][\w-]*)[^>]*?\s(?:src|href)\s*=\s*["'](https?:\/\/[^"'\s>]+)["']/gi)]
    .filter((m) => RESOURCE_TAGS.includes(m[1].toLowerCase()))
    .map((m) => m[2]))];
  if (pageExternalUrls.length === 0) {
    check('no external URLs in the built page', true, 'the built page loads nothing from outside');
  } else {
    pageExternalUrls.forEach((u) => {
      check(`external URL in the built page is declared: ${u}`,
        depUrls.includes(u), depUrls.includes(u) ? 'declared in external.dependencies' : 'NOT DECLARED in external.dependencies');
    });
  }
  // Every declared dependency must actually appear in the built page —
  // a declaration for a URL the page never loads is a phantom.
  if (depsArr.length === 0) {
    check('no external dependencies declared', true, 'external.dependencies is empty — the build is fully local');
  } else {
    depsArr.forEach((d, i) => {
      check(`external.dependencies[${i}] URL appears in the built page`,
        typeof d?.url === 'string' && pageSrc.includes(d.url),
        typeof d?.url === 'string' ? `"${d.url}"` : 'missing url');
    });
  }

}

// Visual Contract v2.3: validateV2_2 plus the teardown delta (TEARDOWN.md
// §6, proposals 1–6 on the contract side — the Arunika 8–5 verdict,
// 2026-12-02). The v2.2 base layer runs first (its schemaVersion and
// top-level-field gates are widened in THIS file only to accept a 2.3
// contract — see the comments inside validateV2_2); validateV2_3 then
// enforces the new fields. Every check name starts with "v2.3 " so a run's
// delta failures are separable from the v2.2 base layer. The
// render-measured companions (hover/transition counts, empty-field ratio,
// jolt visibility) live in qa-site / qa-commercial — this function checks
// the contract DECLARES them; the sibling gates measure them. Gate-and-
// skip, the v2.2 pattern: a missing parent object fails once and its
// dependent checks are not emitted. For hero/type/motion/sections the
// base layer owns existence, so a missing parent there is skipped, not
// re-failed; proof and rhythm are new top-level fields, so v2.3 owns
// their existence and fails them itself.
// Fase 14 (QA_MAP §2b): rebuilt 2026-12-12 — the v2.3 hero/section/type/
// proof/motion/rhythm form gates are DELETEd (only the proof container,
// the labelled-omission rule and named-person format survive); the header
// description above is historical, the per-site notes are authoritative.
function validateV2_3(c) {
  // Fase 14 (QA_MAP §2b): LAYOUT_PATTERNS + sectionNames deleted with the
  // v2.3 layout/proof/rhythm gates below — no v2.3 check reads them anymore.

  // --- hero: benefit lines, not a mood sentence (teardown §1) ---
  // Arunika's H1 is three promises ("POTONG RAPI. / TANPA ANTRE. /
  // HARGA JELAS."), one highlighted; Senja's is a mood sentence and its
  // biggest element is a time. Size is not the issue — weight + caps +
  // words + layers are. These checks measure strength, not count.
  // Fase 14 (QA_MAP §2b): DELETE the whole v2.3 hero block (1093–1122) —
  // h1Lines ≥2 benefit lines, per-line ≥3 chars, highlightedLine,
  // highlightColor token, liveStatus, actionColor role + ≠ highlight, and
  // handoff.kind marquee/ticker. An H1 may be one mood sentence, a highlight
  // may use any means, and a hero may end cleanly without a marquee/ticker
  // handoff. (H1 honesty still lives in v2.4: copy.kind / promisesAttested
  // / moodNote, KEPT.)

  // --- sections: rhythm is layout variety per section (teardown §2) ---
  // Senja has a named idea per section but executes them all in one
  // one-column template with the same spacing. No two adjacent sections
  // may share a layoutPattern, every section needs kicker + H2 + sub, and
  // every section declares its empty-field budget and component minimum.
  // Fase 14 (QA_MAP §2b): DELETE the whole v2.3 sections block (1135–1155) —
  // layoutPattern ∈ 18, kicker+sub mandatory, maxEmptyFieldRatio 0–0.6,
  // minComponents ≥3, and no two adjacent sections sharing a layout. A
  // section declares its own composition; repetition is not a defect.

  // --- type: three gears, enforced (teardown §3) ---
  // Display / label / body. Senja runs on two weights and no labels;
  // Arunika's hierarchy reads even in a fallback font because 900 + caps
  // + tracking survive. The label gear is uppercase + tracking >= .12em.
  // Fase 14 (QA_MAP §2b): DELETE the v2.3 type block (1166–1175) —
  // displayWeight ≥800 and the label gear (uppercase + tracking ≥0.12em)
  // are Arunika typography, not universal hierarchy. (Body/label minimum
  // sizes stay gated in the v2.2 base layer, KEPT.)

  // --- proof without invention (teardown §5) ---
  // The honesty rule is correct and it left a proof vacuum: no named
  // people, no gallery, no FAQ. The fix is honest proof from the brief —
  // barbers with specialties, captioned gallery, FAQ as anticipated
  // objections (not facts), a process section — never invented testimony.
  if (!isPlainObject(c.proof)) {
    check('v2.3 proof is an object', false,
      'proof missing — v2.3: honest proof (named people, gallery, FAQ, process) fills the proof vacuum without inventing anything (teardown §5)');
  } else {
    const p = c.proof;
    // v2.7 brief-driven exception (2026-12-05, ADES consolidation Phase 3):
    // proof.namedPeople may be an empty array ONLY when the brief explicitly
    // forbids staff identities. The waiver is labelled, never silent: it
    // requires namedPeopleForbiddenByBrief === true AND a
    // namedPeopleOmissionReason of >= 20 characters, and it is recorded in
    // the check detail as WAIVED. v2.3–v2.6 retain the original >= 1
    // requirement. This is NARROWER than the exception drafted in Muse
    // PR #28 (which also waived when no real person was verified); that
    // PR is unmerged and its broader waiver is NOT adopted here. A name
    // must never be invented to satisfy this check.
    const namedPeopleOmission = c.schemaVersion === 2.7
      && Array.isArray(p.namedPeople) && p.namedPeople.length === 0
      && p.namedPeopleForbiddenByBrief === true
      && nonEmptyString(p.namedPeopleOmissionReason, 20);
    // Fase 14 (QA_MAP §2b): DELETE proof.namedPeople ≥1 (1205) — a named
    // staff member is one proof strategy, not a requirement. KEEP (a) the
    // labelled-omission check below and the per-person format check.
    if (c.schemaVersion === 2.7) {
      const omissionFieldsPresent = p.namedPeopleForbiddenByBrief !== undefined
        || p.namedPeopleOmissionReason !== undefined;
      // Fase 14 (koordinator, 12 Des 2026 — regresi T2): the V2_3 rewrite
      // deleted the >= 1 check AND the WAIVED detail with it, so a waived
      // omission became indistinguishable in the report from a contract
      // with no named people at all. The kept check still promises the
      // waiver "is recorded in the check detail as WAIVED" — restore it:
      // when the brief-driven exception applies, the PASS detail says so.
      check('v2.7 proof.namedPeople omission is labelled, not silent',
        !omissionFieldsPresent || namedPeopleOmission,
        namedPeopleOmission
          ? 'WAIVED — brief-driven exception: namedPeople empty per brief (namedPeopleForbiddenByBrief === true, reason >= 20 chars)'
          : 'namedPeople omission fields present without a valid brief-driven exception — the waiver requires an empty namedPeople array AND namedPeopleForbiddenByBrief === true AND namedPeopleOmissionReason >= 20 chars; it never applies when named people are present');
    }
    if (Array.isArray(p.namedPeople)) {
      p.namedPeople.forEach((person, i) => check(`v2.3 proof.namedPeople[${i}] has a name and a specialty (>= 3 chars)`,
        isPlainObject(person) && nonEmptyString(person.name, 1) && nonEmptyString(person.specialty, 3),
        `namedPeople[${i}] has no usable name/specialty — v2.3: a named person is a name + a specialty (teardown §5)`));
    }
    // Fase 14 (QA_MAP §2b): DELETE proof.galleryMin ≥4 (1222), proof.faqMin
    // ≥4 (1225), and proof.processSection (1228) — the 4/4 proof package
    // and process-as-closer are Senja/Arunika shapes, not trust itself.
    // The proof object itself stays (KEEP, container) and named people,
    // when present, still need name + specialty (below).
  }

  // --- motion floor (frozen versions) / optional declarations (v2.7) ---
  // Fase 14 (QA_MAP §2b): DELETE the whole v2.3 motion floor (1245–1268) —
  // springEasing mandatory (and the v2.7 "when declared" relaxation with
  // it), persistentMotion marquee/ticker, statefulWidget 3 kinds,
  // minHoverRules/minTransitionRules ≥10. No technique quota is a gate.

  // --- rhythm: one jolt in the middle third (teardown §2) ---
  // Arunika's page is two dark tones + one amber jolt (the marquee).
  // Senja is one bone field after another. The jolt must land mid-page:
  // indices floor(N/3) .. ceil(2N/3)-1 of the sections list.
  // Fase 14 (QA_MAP §2b): DELETE the whole v2.3 rhythm block (1278–1296) —
  // rhythm.jolt object + kind marquee/dark-slab/gallery + section + the
  // middle-third rule. A mid-page jolt is one drama strategy, not a
  // requirement; a page without a jolt is legitimate.
}

// ------------------------------------------------------------------ v2.4: pattern library
// The pattern library lives at <repo>/data/patterns/ (repo root = this
// script's parent dir). ADES_PATTERNS_DIR overrides it — used by the test
// suite, which points at a fixture library so the suite runs anywhere, and
// by any operator whose library lives elsewhere.
// A pattern name is recognised from, in order:
//   - a *.json file's `name` / `pattern` / `id` field, or its `patterns`
//     array (each entry a string, or an object with a name/pattern/id field);
//   - otherwise the basename of a per-pattern *.json / *.md file — except
//     index.json / manifest.json / README.md, which are indexes, not patterns;
//   - a render PNG's basename with its -1440 / -390 viewport suffix stripped
//     (renders/hero-promise-h1-1440.png -> hero-promise-h1). Renders ARE
//     evidence of a pattern: the library is mined WITH renders, so a pattern
//     that only has renders still counts as a named pattern.
// The library is a work in progress (a parallel agent is still writing it);
// the loader reads whatever is there at run time and reports what it found.
// If the directory is missing or empty, the patterns gate fails honestly
// (NOT_VERIFIED, never a silent pass): a contract cannot be certified
// against a library that is not there.
function loadPatternLibrary() {
  const override = process.env.ADES_PATTERNS_DIR;
  const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const dir = override ? resolve(override) : join(repoRoot, 'data', 'patterns');
  const names = new Set();
  let found = false;
  const INDEX_FILES = new Set(['index.json', 'manifest.json', 'readme.md']);
  function addName(n) {
    if (typeof n === 'string' && n.trim()) names.add(n.trim());
  }
  const walk = (d) => {
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch { return; }
    found = true;
    for (const e of entries) {
      const p = join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (e.name.endsWith('.json')) {
        let parsed = null;
        try { parsed = JSON.parse(readFileSync(p, 'utf8')); } catch { /* unreadable JSON: basename still counts */ }
        if (parsed && typeof parsed === 'object') {
          addName(parsed.name);
          addName(parsed.pattern);
          addName(parsed.id);
          if (Array.isArray(parsed.patterns)) {
            for (const entry of parsed.patterns) {
              if (typeof entry === 'string') addName(entry);
              else if (entry && typeof entry === 'object') {
                addName(entry.name);
                addName(entry.pattern);
                addName(entry.id);
              }
            }
          }
          // A per-pattern file with no name fields: its basename IS the name.
          if (!parsed.name && !parsed.pattern && !parsed.id && !parsed.patterns
            && !INDEX_FILES.has(e.name.toLowerCase())) {
            addName(e.name.replace(/\.json$/, ''));
          }
        } else if (!INDEX_FILES.has(e.name.toLowerCase())) {
          addName(e.name.replace(/\.json$/, ''));
        }
      } else if (e.name.endsWith('.md')) {
        if (!INDEX_FILES.has(e.name.toLowerCase())) addName(e.name.replace(/\.md$/, ''));
      } else if (e.name.endsWith('.png')) {
        const base = e.name.replace(/\.png$/, '').replace(/-(1440|390)$/, '');
        if (base) addName(base);
      }
    }
  };
  walk(dir);
  return { dir, found, names };
}

// Visual Contract v2.4: validateV2_2 + validateV2_3 plus the method fix
// (owner verdicts #11-#13, all 5/10 or worse vs Arunika 8/10). The v2.3
// gates measure what is easy to measure; v2.4 measures what the owner
// measures: mined patterns, colour roles + the signal cap, H1 promises, one
// focal point, the hero photo's type, and column balance. Every check name
// starts with "v2.4 " so a run's delta failures are separable from the
// v2.2/v2.3 base layers. Gate-and-skip, the v2.2 pattern: a missing parent
// object fails once and its dependent checks are not emitted. For
// hero.copy / hero.focalPoint / hero.photo the base layer owns hero's
// existence, so a missing hero is skipped, not re-failed; patterns and
// colorRoles are new top-level fields, so v2.4 owns their existence and
// fails them itself.
// Fase 14 (QA_MAP §2c): rebuilt 2026-12-12 — patterns/signal-cap/
// focal-point/photoType/column-balance gates DELETEd, role values opened;
// the header description above is historical, the per-site notes rule.
function validateV2_4(c) {
  // Fase 14 (QA_MAP §2c): KEBAB_RE deleted with the patterns gate below.
  // Fase 14 (QA_MAP §2c): COLOR_ROLES deleted — role values are free now (see below); only coverage is gated.
  // Fase 14 (QA_MAP §2c): PHOTO_TYPES deleted with the photoType enum below.
  // Fase 14 (QA_MAP §2c): SIGNAL_CAP deleted with the signal cap below —
  // the 1–6 budget was calibrated from three sites, not perception.
  // Fase 14 (QA_MAP §2c): MIN/MAX_COLUMN_BALANCE deleted with the minColumnBalance gate below.

  // --- patterns: mined, named, from the library (the method fix) ---
  // Arunika was built by assembling named patterns mined from ~18 repos;
  // ADES builds invent each section from the model's prior. A contract
  // that names no patterns is still inventing, whatever its gates say.
  // Fase 14 (QA_MAP §2c): DELETE the whole v2.4 patterns block (1407–1427) —
  // patterns ≥3 + kebab-case + source + unique + library present +
  // exists-in-library. Mining named patterns is a method, not a quality
  // gate; an original design with no mined pattern is legitimate.

  // --- colorRoles: every colour's role + the signal cap (the green fix) ---
  // R2's bright-green action colour sits on ~10 buttons, outside the dusk
  // palette, fighting the terracotta on every CTA; Arunika's green is used
  // twice (WhatsApp CTA + live dot) and means "WhatsApp/live". The fix is
  // not the hue — it is the count: the signal colour is budgeted like any
  // other scarce resource, and the budget is capped by the system.
  if (!isPlainObject(c.colorRoles)) {
    check('v2.4 colorRoles is an object', false,
      'colorRoles missing — v2.4: every palette token needs a role (brand / signal / background / text) + a signal cap (the green fix)');
  } else {
    const cr = c.colorRoles;
    const tokens = Array.isArray(c.palette?.tokens) ? c.palette.tokens : [];
    const tokenNames = tokens.map((t) => t?.name).filter((n) => typeof n === 'string');
    const roles = isPlainObject(cr.roles) ? cr.roles : {};
    check('v2.4 colorRoles.roles covers every palette token exactly once',
      tokenNames.length > 0 && tokenNames.every((n) => n in roles) && Object.keys(roles).every((n) => tokenNames.includes(n)),
      tokenNames.length === 0 ? 'the contract has no palette tokens to cover — the palette is the base layer\'s job, and it already failed'
        : `tokens: ${tokenNames.join(', ')}; roles given for: ${Object.keys(roles).join(', ') || '(none)'} — v2.4: every token gets exactly one role, no token left role-less, no role for a token that does not exist`);
    // Fase 14 (QA_MAP §2c): DELETE the colorRoles values enum — roles are
    // free (brand/signal/background/text/accent/...); only coverage (every
    // token exactly once) and ≥1 brand / ≥1 background are gated.
    const roleList = Object.values(roles);
    check('v2.4 colorRoles has at least one brand role', roleList.includes('brand'),
      'no brand role — v2.4: the palette needs a brand voice (the colour the visitor remembers)');
    check('v2.4 colorRoles has at least one background role', roleList.includes('background'),
      'no background role — v2.4: the palette needs a field colour (a page is mostly field, not voice)');
    // Fase 14 (QA_MAP §2c): DELETE "at most 2 signal roles" (1463) — a
    // palette with 3 shouting colours is not a defect; signalHex = the
    // signal token (below) still keeps the declaration consistent.
    const signalHex = typeof cr.signalHex === 'string' ? normaliseHex(cr.signalHex) : null;
    // Fase 14 (QA_MAP §2c): DELETE signalMaxElements 1–6 (1465) — the system
    // cap 6 was calibrated from Arunika 4 / rematch 8 / R2 9, not perception.
    check('v2.4 colorRoles.signalHex is a valid hex', !!signalHex,
      `signalHex="${cr.signalHex ?? 'missing'}" — v2.4: the signal colour as rendered, e.g. "#25D366"`);
    if (signalHex) {
      const signalTokens = tokens.filter((t) => roles[t?.name] === 'signal');
      check('v2.4 colorRoles.signalHex equals a signal-role token hex',
        signalTokens.some((t) => normaliseHex(t.hex) === signalHex),
        signalTokens.length === 0 ? 'no token has role "signal" — the signalHex names a colour that is not declared as the signal colour'
          : `signal token(s): ${signalTokens.map((t) => `${t.name} ${t.hex}`).join(', ')} — v2.4: the counted colour must be the declared signal colour`);
    }
    // The action colour is a voice, not a field: it must be the signal
    // colour or a brand colour. (Arunika's WhatsApp CTA is green = signal;
    // a terracotta/amber CTA is brand. Either is legitimate — what the cap
    // measures is the COUNT, not the hue.)
    // Fase 14 (QA_MAP §2c): DELETE the hero.actionColor role rule (1485) —
    // a CTA in a text/background colour with passing contrast is legitimate.
  }

  // --- hero.copy: H1 lines are customer promises — or a declared mood line (v2.7, Fase 3C) ---
  // The machine check is shape: short lines, each a promise (or, on v2.7, a
  // declared mood line). Whether a line is fresh wording, a real promise
  // rather than a slogan, or reads as a typo (R2: "JAMMU SUDAH DITAHAN"
  // reads as a typo of jamu before it reads as jam-mu) is the fresh-context
  // critic's job — the validator cannot judge wording and does not claim to.
  // The one-visual-line rule is the render's job (qa-commercial --v24); the
  // validator checks the line is short enough to have a chance of fitting.
  // Fase 3C (2026-12-11): the v2.4 rule — "every H1 is a promise" — was a
  // false universal. A brief may forbid promises outright (Roda Pagi: thesis
  // "No promises, just the work", stanceAgainst generic promises), and
  // forcing a promise into such a build manufactures a false attestation or
  // bends the design to fit the gate. v2.7 contracts must therefore DECLARE
  // the H1's kind explicitly: "promise" (attest true) or "mood" (attest false
  // as an explicit declaration, plus a moodNote saying why it is not a
  // promise and where the checkable claims live). The critic's job grows by
  // one item for mood H1s: verify from the render that the mood line carries
  // no guarantee language, and that any outcome it implies is stated WITH
  // its condition in the hero or adjacent (heroSub / evidence / rules).
  // Contracts at v2.4–v2.6 keep the frozen v2.4 rule below — an old version
  // is certified against its own version, never re-judged by a newer gate.
  if (isPlainObject(c.hero)) {
    const h = c.hero;
    // Fase 14 (QA_MAP §2c): DELETE the hero.copy object gate + maxWordsPerLine
    // 1–5 (1516–1519), promisesAttested === true for contracts <2.7 (1537 —
    // the "every H1 is a promise" rule, itself recognised as a false
    // universal), and per-line H1 ≤ maxWords (1543). KEEP (a) the v2.7
    // Fase 3C honesty checks below: kind promise/mood, promisesAttested
    // matches kind, moodNote ≥20 when mood.
    if (isPlainObject(h.copy) && c.schemaVersion === 2.7) {
      const kind = h.copy.kind;
      check('v2.7 hero.copy.kind is "promise" or "mood"',
        kind === 'promise' || kind === 'mood',
        `kind=${kind ?? 'missing'} — v2.7 (Fase 3C): the builder must declare whether the H1 is a customer promise or a mood line; a missing kind is a FAIL, not a default`);
      check('v2.7 hero.copy.promisesAttested matches kind (true for promise, false for mood)',
        (kind === 'promise' && h.copy.promisesAttested === true)
          || (kind === 'mood' && h.copy.promisesAttested === false),
        `kind=${kind ?? 'missing'} promisesAttested=${h.copy.promisesAttested ?? 'missing'} — v2.7 (Fase 3C): a promise H1 attests true; a mood H1 attests false explicitly — the false is a declaration, not a failure. Never attest true for a mood line`);
      check('v2.7 hero.copy.moodNote explains the mood line when kind is "mood" (>= 20 chars)',
        kind !== 'mood' || (typeof h.copy.moodNote === 'string' && h.copy.moodNote.trim().length >= 20),
        kind === 'mood'
          ? `moodNote=${typeof h.copy.moodNote === 'string' ? `${h.copy.moodNote.trim().length} chars` : 'missing'} — v2.7 (Fase 3C): a mood H1 must say why it is not a promise and where the checkable claims live (heroSub / evidence / rules); the critic verifies it from the render`
          : 'kind is not "mood" — no mood note required');
    }

    // Fase 14 (QA_MAP §2c): DELETE the hero.focalPoint block (1556–1561) —
    // "exactly 1 loud element and it must be the H1" is an Arunika focus
    // budget. Any element (wordmark, price, photo, H1) may dominate first
    // impression; that is judged from the render (R-FOCUS).

    // --- hero.photo: the photo's type + evidence (human-attested) ---
    // Arunika's photo is a human moment (barber + client, faces, warm skin)
    // — you feel the service. R2's is an empty, cluttered, filtered interior
    // — you see a room. No person = no character. The "human moment"
    // judgment is HUMAN-ATTESTED: the builder attests it here and the
    // fresh-context critic checks it from the render. There is no
    // machine-vision check and none is claimed — a builder who declares
    // humanMoment for an empty room is caught by the critic, not by this
    // script. What the machine CAN check: the type is declared, the evidence
    // says what the photo shows, and (in QA) a non-humanMoment hero is not
    // photo-dominant.
    if (!isPlainObject(h.photo)) {
      check('v2.4 hero.photo is an object', false,
        'hero.photo missing — v2.4: the hero photo\'s type (humanMoment vs other) + evidence of what it shows must be declared');
    } else {
      // Fase 14 (QA_MAP §2c): DELETE the hero.photo.photoType closed enum
      // (1577) — a photo may be aerial, flat-lay, or anything else; the
      // evidence check below (what the photo shows, ≥10 chars) is KEPT (a).
      check('v2.4 hero.photo.evidence describes what the photo shows (>= 10 chars)',
        nonEmptyString(h.photo.evidence, 10),
        typeof h.photo.evidence === 'string' ? `"${h.photo.evidence}" — v2.4: evidence names what the photo shows + its source; a one-word claim is not evidence` : 'evidence missing — v2.4: what does the photo show, and where is it from?');
    }
  }

  // --- sections: column balance (the empty-field fix) ---
  // v2.3 measured vertical span (content top/bottom vs section height). It
  // passes a section whose content spans the full height in ONE column while
  // the other column is an empty void — R2's booking: the summary panel is
  // much shorter than the form column, a large empty bone void to the right
  // of the Jam/Nama steps, and the span reads fine. v2.4 declares the
  // balance budget per section; qa-site --v24 measures it from the render
  // (shortest column content height / tallest, per row of side-by-side
  // columns). Calibrated: Arunika's worst real row is its sticky process pin
  // at 0.51; R2 booking is 0.38, rematch booking 0.35. Below 0.4 is not a
  // budget (it would pass R2's 0.38 void); above 0.9 demands near-identical
  // columns no real row meets.
  // Fase 14 (QA_MAP §2c): DELETE the minColumnBalance block (1602) — the
  // 0.4–0.9 column-balance budget was calibrated from Arunika 0.51 vs R2
  // 0.38, not a universal defect threshold.
}


// Visual Contract v2.5: validateV2_2 + validateV2_3 + validateV2_4 plus the
// motion layer (owner verdict #14, 2026-12-03: Pangkas Senja v2.4 scores
// 7.5/10 — structure/layout/rhythm now good, but the hero is weak visually,
// business character is absent, and the site does not feel alive; the
// Remotion + Higgsfield research found the alive feel comes from free
// open-source web tech — ScrollTrigger advanced patterns first, then Lenis,
// then CSS scroll-driven animations, then one WebGL signature per build (OGL
// first, Three.js only for a real 3D scene); nothing React/Remotion/
// Higgsfield). Every check name starts with "v2.5 " so a run's delta
// failures are separable from the v2.2/v2.3/v2.4 base layers. Gate-and-skip,
// the v2.2 pattern: a missing parent object fails once and its dependent
// checks are not emitted. The base layer owns motion's existence, so a
// missing motion object is skipped, not re-failed; patterns, budget, lenis,
// webgl and cssScrollDriven are new motion fields, so v2.5 owns their
// existence and fails them itself.
//
// What this function checks (the contract DECLARES them):
//   - motion.patterns: >= 2 named motion patterns, each kebab-case with a
//     source, unique, existing in data/patterns/ (same loader as v2.4,
//     ADES_PATTERNS_DIR override), at least one scrub and one pin pattern.
//   - motion.budget: maxPinnedSections 0-2, maxWebGL 0-1,
//     maxHorizontalSections 0-1 — small on purpose (one pinned section, one
//     WebGL canvas, one horizontal section at most; a build that pins,
//     scrubs and WebGLs everything is a showreel, not a shop).
//   - motion.lenis: enabled is a boolean; disabledOnTouch and
//     disabledOnReducedMotion are exactly true — Lenis is never active on
//     touch or under prefers-reduced-motion (the render check is
//     qa-site --v25).
//   - motion.webgl: library ogl | threejs | none; fallback "static-image"
//     when a library is used, "none" when library is "none".
//   - motion.cssScrollDriven: a boolean. DECLARED-ONLY — no render gate
//     measures it (its @supports-guarded progressive enhancement degrades
//     to the finished static state, which is the behaviour, not a defect).
//   - page presence (index.html next to the contract): a declared scrub
//     pattern needs a data-scrub element, a pin pattern a data-pin element,
//     a horizontal pattern a data-horizontal element, lenis.enabled a
//     "lenis" reference, a WebGL library a data-webgl canvas + a
//     data-webgl-fallback image — and the counted markers must fit the
//     budget. The markers are the contract between builder and QA: QA finds
//     scrub/pin elements from the render by these attributes. When
//     index.html is missing the page checks FAIL honestly (NOT VERIFIED,
//     never a silent pass) — exactly the v2.1 binary-asset rule.
// The render-measured companions (Lenis off under reduced motion, WebGL
// fallback renders, scrub scrubs, pin pins, no overflow / layout shift
// from scrub/pin) live in qa-site / qa-commercial --v25.
// Fase 14 (QA_MAP §2d): rebuilt 2026-12-12 — motion.patterns/scrub+pin/
// budget-caps/page-count gates DELETEd, markers DEMOTEd to diagnostics,
// webgl.library enum opened; the header description above is historical.
function validateV2_5(c) {
  // Fase 14 (QA_MAP §2d): KEBAB_RE deleted with the motion.patterns gate below.
  // Fase 14 (QA_MAP §2d): WEBGL_LIBS deleted with the webgl.library enum below — any library is legitimate.
  // The site sits beside the contract. The page checks below need it;
  // a bare contract (no index.html next to it) cannot prove its markers,
  // so those checks fail as NOT VERIFIED rather than passing silently.
  const siteDir = dirname(resolve(contractPath));
  const pagePath = join(siteDir, 'index.html');
  let pageSrc = '';
  let pageFound = false;
  try { pageSrc = readFileSync(pagePath, 'utf8'); pageFound = true; } catch { /* reported by the checks that need the page */ }
  // Count attribute markers in the page source. The \b keeps data-pin
  // from matching data-pinned, and data-webgl=" from matching
  // data-webgl-fallback=" (the fallback is counted separately, never as
  // a canvas). HTML comments are stripped first: a marker named in a
  // comment is documentation, not an element — the fixture stub names
  // its own markers in a comment and must not count twice. A marker
  // inside a JS string would still count — a builder who writes
  // "data-pin" in a string without an element is caught by the QA render
  // count, not here; this is the declaration-side count.
  const pageNoComments = pageSrc.replace(/<!--[\s\S]*?-->/g, '');
  // Fase 14 (QA_MAP §2d): countMarker deleted with the budget-count checks below.

  if (!isPlainObject(c.motion)) return; // base layer owns motion's existence
  const m = c.motion;

  // --- motion.patterns: named, mined, from the library (like v2.4) ---
  // v2.4 fixed invented SECTIONS by naming mined visual patterns; v2.5
  // does the same for MOTION. A build that declares "smooth scroll + nice
  // parallax" in prose but names no pattern is still inventing its motion
  // from the model's prior — and the prior's motion is one GSAP reveal
  // counted 25 times.
  const declaredNames = Array.isArray(m.patterns)
    ? m.patterns.map((p) => p?.pattern).filter((n) => typeof n === 'string')
    : [];
  // Fase 14 (QA_MAP §2d): DELETE the whole v2.5 motion.patterns block
  // (1693–1726) — patterns ≥2 + kebab/source/unique/library/in-library,
  // and the mandatory ≥1 scrub AND ≥1 pin. Motion is judged by behaviour
  // from the render, not by named techniques. (declaredNames above is
  // KEPT: the demoted marker diagnostics below still read it.)

  // --- motion.budget: small, checkable caps ---
  if (!isPlainObject(m.budget)) {
    check('v2.5 motion.budget is an object', false,
      'motion.budget missing — v2.5: the per-build motion budget (maxPinnedSections 0-2, maxWebGL 0-1, maxHorizontalSections 0-1) caps the spectacle; without a budget every section gets pinned');
  } else {
    // Fase 14 (QA_MAP §2d): DELETE the budget caps (1738–1744) —
    // maxPinned 0–2 / maxWebGL 0–1 / maxHorizontal 0–1 are spectacle caps,
    // not quality gates. The budget OBJECT check above stays (KEEP, wadah).
  }

  // --- motion.lenis: smooth scroll, off on touch + reduced motion ---
  // Lenis is the highest-leverage add (research step 2) and the easiest
  // to get wrong: a smooth-scroll library that keeps smoothing under
  // prefers-reduced-motion is a motion-sickness machine, not a premium
  // feel. The flags are policy, not preference — exactly true, always.
  if (!isPlainObject(m.lenis)) {
    check('v2.5 motion.lenis is an object', false,
      'motion.lenis missing — v2.5: Lenis smooth scroll must be declared (enabled true/false) with its off-switches; silence is not a decision');
  } else {
    check('v2.5 motion.lenis.enabled is a boolean', typeof m.lenis.enabled === 'boolean',
      `lenis.enabled=${m.lenis.enabled ?? 'missing'} — v2.5: say whether the build uses Lenis (true/false)`);
    check('v2.5 motion.lenis.disabledOnTouch is exactly true', m.lenis.disabledOnTouch === true,
      `disabledOnTouch=${m.lenis.disabledOnTouch ?? 'missing'} — v2.5: Lenis is OFF on touch devices, always (touch scrolling is already smooth; smoothing it again fights the OS)`);
    check('v2.5 motion.lenis.disabledOnReducedMotion is exactly true', m.lenis.disabledOnReducedMotion === true,
      `disabledOnReducedMotion=${m.lenis.disabledOnReducedMotion ?? 'missing'} — v2.5: Lenis is OFF under prefers-reduced-motion, always (qa-site --v25 measures this from the render)`);
  }

  // --- motion.webgl: one signature canvas + a static-image fallback ---
  // OGL first (~25KB, shader/distortion), Three.js only when a real 3D
  // scene is needed (ESM-only since r160, import map, needs HTTP(S) not
  // file:// — so the fallback is not optional, it is the contract: a
  // build opened from disk must still show the image).
  if (!isPlainObject(m.webgl)) {
    check('v2.5 motion.webgl is an object', false,
      'motion.webgl missing — v2.5: the one WebGL signature must be declared (library ogl/threejs/none + fallback); "no WebGL" is a declaration (library "none"), not a silence');
  } else {
    const w = m.webgl;
    // Fase 14 (QA_MAP §2d): DELETE the webgl.library closed enum (1776) —
    // any WebGL library is legitimate (Babylon.js, raw WebGL, ...). What is
    // gated is that a library is DECLARED and the fallback rule holds.
    check('v2.5 motion.webgl.library is declared (any library)',
      nonEmptyString(w.library),
      `webgl.library="${w.library ?? 'missing'}"`);
    const fbOk = nonEmptyString(w.library)
      && (w.library === 'none' ? w.fallback === 'none' : w.fallback === 'static-image');
    check('v2.5 motion.webgl.fallback is "static-image" when a WebGL library is used, "none" when library is "none"',
      fbOk,
      `webgl.library="${w.library ?? '?'}" fallback="${w.fallback ?? 'missing'}" — v2.5: a WebGL build MUST declare a static-image fallback (qa-site --v25 renders it with WebGL off, over file://); a no-WebGL build declares fallback "none"`);
  }

  // --- motion.cssScrollDriven: declared-only (see header) ---
  check('v2.5 motion.cssScrollDriven is a boolean', typeof m.cssScrollDriven === 'boolean',
    `cssScrollDriven=${m.cssScrollDriven ?? 'missing'} — v2.5: say whether the build uses CSS scroll-driven animations as progressive enhancement (true/false); no render gate measures this, the declaration is the check`);

  // --- page presence: the markers QA finds the motion by ---
  // Scrubbed elements carry data-scrub, pinned elements data-pin,
  // horizontal sections data-horizontal, the WebGL canvas data-webgl and
  // its fallback image data-webgl-fallback. Without the markers QA cannot
  // find the motion from the render — and a build whose motion exists
  // only in the contract is not a motion build.
  const pageDetail = pageFound ? '' : 'index.html not found — NOT VERIFIED';
  // Fase 14 (QA_MAP §2d): markers data-scrub/pin/horizontal are DEMOTED to
  // diagnostics — they help QA find motion, but motion without a marker is
  // not a fail (render QA measures behaviour directly, checks 17/18).
  if (declaredNames.some((n) => n.includes('scrub')) && !(pageFound && pageNoComments.includes('data-scrub'))) {
    warn('v2.5 page marks scrubbed elements with data-scrub', pageDetail || 'a declared scrub pattern needs a data-scrub element in index.html');
  }
  if (declaredNames.some((n) => n.includes('pin')) && !(pageFound && pageNoComments.includes('data-pin'))) {
    warn('v2.5 page marks pinned elements with data-pin', pageDetail || 'a declared pin pattern needs a data-pin element in index.html');
  }
  if (declaredNames.some((n) => n.includes('horizontal')) && !(pageFound && pageNoComments.includes('data-horizontal'))) {
    warn('v2.5 page marks horizontal sections with data-horizontal', pageDetail || 'a declared horizontal pattern needs a data-horizontal element in index.html');
  }
  if (isPlainObject(m.lenis) && m.lenis.enabled === true) {
    check('v2.5 page loads Lenis when motion.lenis.enabled is true',
      pageFound && /lenis/i.test(pageNoComments), pageDetail || 'lenis.enabled is true but no "lenis" reference in index.html (vendored file or declared CDN script)');
  }
  // Fase 14 (QA_MAP §2d): the data-webgl canvas marker is DEMOTED to a
  // diagnostic (same reason as above); the condition is opened to any
  // non-'none' library now that the enum is gone. The static-image
  // fallback check below stays a hard gate (a).
  if (isPlainObject(m.webgl) && m.webgl.library && m.webgl.library !== 'none') {
    if (!(pageFound && pageNoComments.includes('data-webgl="'))) {
      warn('v2.5 page has a WebGL canvas (data-webgl) when motion.webgl.library is not "none"', pageDetail || 'a WebGL library is declared but no data-webgl canvas in index.html');
    }
    check('v2.5 page has a static-image fallback (data-webgl-fallback) for the WebGL canvas',
      pageFound && pageNoComments.includes('data-webgl-fallback'), pageDetail || 'a WebGL library is declared but no data-webgl-fallback image in index.html — the fallback is the contract');
  }

  // Fase 14 (QA_MAP §2d): DELETE the budget-count checks (1824–1834) —
  // page data-pin/webgl/horizontal counts ≤ caps, with the caps (Q35).
}

// ------------------------------------------------------------------- v2.6
// validateV2_6 — the G1 signature fix (owner verdict #19, 2026-12-03:
// Pangkas Senja v40 scores 9/10, but the G1 gate failed its hero 2/1 —
// the signature pin-shrink and the annotation toggle were both counted
// per section. The finding is in the gate, not the page: the signature
// (DM-3) is counted at BUILD level, not in the G1 section count, so a
// hero-first build whose signature lives in the hero can pass G1.
// Every check name starts with "v2.6 " so a run's delta failures are
// separable from the v2.2/v2.3/v2.4/v2.5 base layers. Gate-and-skip, the
// v2.2 pattern: a missing parent object fails once and its dependent
// checks are not emitted. The base layer owns motion's existence, so a
// missing motion object is skipped, not re-failed; vocabulary,
// interactions, signature and rejected are new motion fields, so v2.6
// owns their existence and fails them itself. The budget caps are
// v2.6-owned too — but only the two NEW caps: motion.budget itself is
// v2.5-owned, so a missing budget fails the v2.5 gate, and v2.6 emits its
// own B0 gate only so a v2.4/v2.2 contract fails exactly one v2.6 budget
// check instead of two cap checks on a parent that does not exist.
//
// What this function checks (the contract DECLARES them):
//   - motion.vocabulary: >= 1 effect name, each in the §8.4 enum (15
//     names), unique. Decorative parallax, glitch, decorative burst,
//     motion-trail and impact-shake are NOT in the enum.
//   - motion.interactions: >= 1 strong interaction, each with section +
//     effect + trigger (hover/drag/scroll/click) + purpose (>= 10 chars) +
//     fallback (static/tap/scroll-reveal/none-if-decorative); every effect
//     must be in motion.vocabulary (not merely in the §8.4 enum —
//     otherwise the vocabulary would be a decorative list); at most 1
//     interaction per section (THE G1 check); the (section, effect) pair
//     of the signature must never also appear here.
//   - motion.signature: an object with section (a name in sections[] —
//     NEW in v2.6, so the G1 exclusion is machine-checkable), effect (in
//     motion.vocabulary), justification (>= 20 chars — without one the
//     signature is not built), webgl (a boolean; true requires
//     budget.maxWebGL 1 AND a WebGL library, not "none").
//   - motion.rejected: a non-empty array of plain strings (>= 3 chars),
//     each naming a rejected effect with its one-line reason inside the
//     string. Membership in the five rejected names is NOT checked — the
//     strings are the record, not an enum.
//   - motion.budget caps: maxInteractionsPerSection exactly 1,
//     maxSignatureElements exactly 1.
//   - page presence (index.html next to the contract): the signature
//     element is marked data-signature, exactly one element. The
//     exactly-one check is only emitted when the presence check passes
//     (a count of zero is the presence failure, not a second failure).
// The render-measured companion (the pin entry/exit continuity gate —
// check (20)) lives in qa-commercial --v26.
// Fase 14 (QA_MAP §2e): rebuilt 2026-12-12 — vocabulary/interactions/
// signature/budget/page-marker gates DELETEd (only the WebGL-signature
// consistency check survives), rejected DEMOTEd to a warning; the header
// description above is historical, the per-site notes rule.
function validateV2_6(c) {
  // Fase 14 (QA_MAP §2e): VOCABULARY / TRIGGERS / FALLBACKS deleted with the
  // vocabulary + interactions gates below — no closed effect/trigger lists.
  // Fase 14 (QA_MAP §2e): the page-reading block + countMarker deleted —
  // the only page checks in v2.6 (data-signature presence / exactly-one)
  // are deleted below, so nothing here reads the page anymore.

  if (!isPlainObject(c.motion)) return; // base layer owns motion's existence
  const m = c.motion;
  // Fase 14 (QA_MAP §2e): sectionNames / vocabNames deleted with the
  // vocabulary + interactions + signature gates below.

  // --- motion.vocabulary: the §8.4 effect list, this build's subset ---
  // The vocabulary binds the effects: an interaction or signature effect
  // that is not in it is an effect the build never committed to. The enum
  // check (V2) is per entry so one bad name fails exactly its own check.
  // Fase 14 (QA_MAP §2e): DELETE the whole v2.6 vocabulary block (1933–
  // 1943) — vocabulary ≥1 + the closed §8.4 enum of 15 effects + unique.
  // glitch / decorative parallax / motion-trail / impact-shake and any
  // other effect are legitimate; no effect list is a gate.

  // --- motion.interactions + G1: at most 1 strong interaction per section ---
  // G1 counts motion.interactions[] per section. The signature is never
  // in this list, so it is never counted here — that exclusion is the
  // whole v2.6 fix, and it is enforced by I5 (a signature pair that also
  // appears here fails) rather than by silently subtracting it.
  // Fase 14 (QA_MAP §2e): DELETE the whole v2.6 interactions block
  // (1953–1981) — interactions ≥1 + section/effect/trigger/purpose/
  // fallback format + effect-in-vocabulary + at most 1 strong interaction
  // per section (G1). A section with two interactions is legitimate.

  // --- motion.signature: declared once per build, never also in interactions ---
  // I5 is only emitted when the signature is an object: when it is
  // missing, S0 is the one failure and there is no pair to compare.
  // (The same rule holds for the page checks P1/P2 below.)
  // Fase 14 (QA_MAP §2e): DELETE motion.signature as a requirement
  // (1994–2011: object + section + effect-in-vocabulary + justification +
  // webgl boolean), the "signature not in interactions" rule (2024), and
  // the v2.7 null-signature vacuous pass (1992) with it — a build needs no
  // single "remembered thing". KEEP (a) the one consistency check (2014),
  // re-homed here: a signature that DOES claim WebGL still needs the
  // WebGL slot + a WebGL library.
  if (isPlainObject(m.signature) && m.signature.webgl === true) {
    check('v2.6 motion.signature.webgl true requires budget.maxWebGL 1 and a WebGL library',
      isPlainObject(m.budget) && m.budget.maxWebGL === 1
        && isPlainObject(m.webgl) && m.webgl.library !== 'none',
      `signature.webgl is true but budget.maxWebGL=${isPlainObject(m.budget) ? m.budget.maxWebGL : 'no budget'} and motion.webgl.library="${isPlainObject(m.webgl) ? m.webgl.library : 'no webgl'}" — v2.6: a WebGL signature needs the one WebGL slot (budget.maxWebGL 1) and a WebGL library`);
  }

  // --- motion.rejected: the effects considered, then rejected ---
  // Plain strings, each carrying its one-line reason ("glitch — reads as
  // an error"). Membership in the five rejected names is NOT checked:
  // the strings are the record of a decision, not an enum.
  // Fase 14 (QA_MAP §2e): motion.rejected is DEMOTED to a warning —
  // recording rejections is good process, not a requirement.
  if (!Array.isArray(m.rejected)) {
    warn('v2.6 motion.rejected is a non-empty array', 'motion.rejected missing — recording at least one considered-then-rejected effect is good process, not a requirement');
  } else {
    if (m.rejected.length < 1) warn('v2.6 motion.rejected is a non-empty array', '0 rejected effect(s) recorded — recording rejections is good process, not a requirement');
    m.rejected.forEach((entry, i) => {
      if (!(typeof entry === 'string' && entry.trim().length >= 3)) {
        warn(`v2.6 motion.rejected[${i}] names a rejected effect (>= 3 chars)`, 'a rejected effect is a plain string naming the effect and its reason');
      }
    });
  }

  // --- motion.budget caps (v2.6): exactly 1 interaction per section, exactly 1 signature ---
  // Parent-gate: a missing budget fails once here (B0) and the two cap
  // checks are skipped. A missing budget already fails the v2.5 gate —
  // this gate exists so a v2.4/v2.2 contract fails exactly one v2.6
  // budget check, the same parent-gate pattern as v2.5.
  // Fase 14 (QA_MAP §2e): DELETE the v2.6 budget block (2054–2060) —
  // the budget object + maxInteractionsPerSection === 1 +
  // maxSignatureElements === 1 caps. (The v2.5 budget-object check,
  // KEEP as wadah, already covers a missing budget.)

  // --- page presence: the signature element, marked data-signature ---
  // Only emitted when the signature is an object (same rule as I5). The
  // exactly-one check is only emitted when the presence check passes: a
  // count of zero IS the presence failure, not a second failure.
  // Fase 14 (QA_MAP §2e): DELETE the signature page block (2072–2076) —
  // the data-signature marker and the exactly-one-data-signature rule.
  // A build may mark zero, one, or several signature moments.
}

// Visual Contract v2.7: task-led motion policy. All v2.2-v2.6 visual,
// content, contrast, image, density and safety gates stay active.
// Motion can be none. Selected effects must still be declared and measured.
// Fase 14 (QA_MAP §2f): rebuilt 2026-12-12 — mode enum opened, rationale
// DEMOTEd, mode-none purity checks + handoff/scaffold enums DELETEd;
// selective-consistency + resources checks survive (see per-site notes).
function validateV2_7(c) {
  const m = c.motion;
  const mode = m?.mode;
  // Fase 14 (QA_MAP §2f): motion.mode enum OPENED — any mode may be declared
  // (none/selective/rich/...). What is gated is consistency between the
  // declared mode and the techniques used, not the value itself.
  check('v2.7 motion.mode is declared (any mode)', nonEmptyString(mode),
    `mode=${mode ?? 'missing'} — Fase 14: the mode is declared freely; consistency with the techniques used is what is checked below`);
  // Fase 14 (QA_MAP §2f): motion.rationale ≥20 DEMOTED to a warning.
  if (!nonEmptyString(m?.rationale, 20)) warn('v2.7 motion.rationale explains the motion decision (>= 20 chars)', 'no rationale recorded for the motion choice');
  const handoff = c.hero?.handoff?.kind;
  // Fase 14 (QA_MAP §2f): DELETE the hero.handoff closed enum (2092) — the
  // handoff is declared freely (video-loop, fade, ...).
  const patterns = Array.isArray(m?.patterns) ? m.patterns : [];
  const vocab = Array.isArray(m?.vocabulary) ? m.vocabulary : [];
  const interactions = Array.isArray(m?.interactions) ? m.interactions : [];
  const signature = isPlainObject(m?.signature);
  const persistent = isPlainObject(m?.persistentMotion);
  if (mode === 'none') {
    // Fase 14 (QA_MAP §2f): DELETE the 12 mode-none purity checks (2099–
    // 2110) and the no-marker loop (2114) — mode none means "no motion is
    // claimed", verified from the render, not from a prohibition list.
    // KEEP (a) the index.html existence check (2116): the render-side
    // marker audit needs a page to inspect.
    const page = join(dirname(resolve(contractPath)), 'index.html');
    check('v2.7 none mode marker audit has index.html to inspect', existsSync(page),
      existsSync(page) ? '' : 'NOT VERIFIED — no index.html beside the contract');
  } else if (mode === 'selective') {
    const anyDeclared = patterns.length > 0 || vocab.length > 0 || interactions.length > 0 || signature || persistent
      || (typeof m?.heroLoadInMs === 'number' && m.heroLoadInMs > 0)
      || (typeof m?.revealCount === 'number' && m.revealCount > 0)
      || (typeof m?.parallaxPct === 'number' && m.parallaxPct > 0)
      || (m?.lenis?.enabled === true)
      || (m?.webgl?.library && m.webgl.library !== 'none')
      || (m?.cssScrollDriven === true);
    check('v2.7 selective mode declares at least one motion technique', anyDeclared);
    if (handoff === 'marquee' || handoff === 'ticker') check('v2.7 animated hero handoff has matching persistent motion', persistent && m.persistentMotion.kind === handoff);
    if (interactions.length > 0) check('v2.7 selective interactions have a vocabulary', vocab.length > 0);
    check('v2.7 signature budget matches signature choice', signature ? m?.budget?.maxSignatureElements === 1 : m?.budget?.maxSignatureElements === 0);
  }

  // --- resources (Fase 6A, v2.7): optional registry declarations ---
  // Shape only here (array of {resource kebab-case, use >= 10 chars},
  // unique slugs). Existence in data/resources/ + license-verified status
  // are enforced by the structural validator, which reads the registry —
  // the same split as patterns.
  const resources = c.resources;
  check('v2.7 resources (optional): if present, an array', resources === undefined || Array.isArray(resources));
  if (Array.isArray(resources)) {
    check('v2.7 resources entries have a kebab-case slug + use >= 10 chars',
      resources.every((r) => isPlainObject(r) && /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(r.resource ?? '') && nonEmptyString(r.use, 10)));
    check('v2.7 resources slugs are unique', new Set(resources.map((r) => r.resource)).size === resources.length);
  }

  // --- scaffold (Fase 12, v2.7): optional page shape ---
  // The compiler renders three genuinely different shapes; the value
  // must name one of them. Fase 24 (D10): there is NO silent default —
  // the old comment "Absent = 'monument' (the historic shape, so every
  // pre-Fase-12 contract is unaffected)" was stale: since Fase 14 (C-01)
  // a missing/unknown scaffold FAILS the build loudly in scaffoldFor(),
  // never silently renders monument. This validator stays silent on
  // absence (the loud failure lives at compile time).
  // Fase 14 (QA_MAP §2f): DELETE the scaffold closed enum (2149) — the
  // scaffold is declared freely; the compiler must support an open
  // registry of shapes (compiler spec §6, other worker).

  // --- siteKind + type.fonts (kalibrasi per jenis situs, 13 Des 2026) ---
  // siteKind: 'landing' | 'functional'; tanpa deklarasi = landing (gate
  // lama) — jadi nilai lain adalah kesalahan deklarasi, bukan default.
  // type.fonts: self-hosted woff2 (M14) — family harus di type.families,
  // file path lokal .woff2, weightRange [min, max] dalam 100..900.
  // Keberadaan file di disk dicek validator struktural (validate-contract),
  // yang punya contractDir — di sini bentuknya saja.
  check('v2.7 siteKind, if present, is landing|functional',
    c.siteKind === undefined || c.siteKind === 'landing' || c.siteKind === 'functional',
    `siteKind=${c.siteKind ?? 'tidak dideklarasikan (= landing)'}`);
  if (Array.isArray(c.type?.fonts)) {
    const fams = Array.isArray(c.type?.families) ? c.type.families : [];
    check('v2.7 type.fonts families are declared in type.families',
      c.type.fonts.every((f) => typeof f?.family === 'string' && fams.includes(f.family)),
      c.type.fonts.map((f) => f?.family).join(', '));
    check('v2.7 type.fonts files are local .woff2 paths',
      c.type.fonts.every((f) => typeof f?.file === 'string' && /\.woff2$/i.test(f.file) && !/^https?:\/\//.test(f.file) && !f.file.startsWith('//')),
      c.type.fonts.map((f) => f?.file).join(', '));
    check('v2.7 type.fonts weightRanges are [min, max] within 100..900',
      c.type.fonts.every((f) => Array.isArray(f?.weightRange) && f.weightRange.length === 2
        && f.weightRange.every((w) => typeof w === 'number' && w >= 100 && w <= 900)
        && f.weightRange[0] <= f.weightRange[1]),
      c.type.fonts.map((f) => JSON.stringify(f?.weightRange)).join(', '));
  }
}

// Version dispatch: ONE branch runs, then the process exits after the
// output drains (exitAfterFlush). The branches are an if/else-if chain
// (not separate ifs) and the pass line lives in an else — because
// exitAfterFlush is deferred, a fall-through would otherwise run the
// v1.2 body after a 2.x verdict (8 extra checks) and print PASS after
// FAIL. The v1.2 body runs only in the final else.
if (c.schemaVersion===2.7){
  validateV2_2(c); validateV2_3(c); validateV2_4(c); validateV2_5(c); validateV2_6(c); validateV2_7(c);
  const failedV27=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV27.length)+'/'+checks.length+' checks passed.');
  if(failedV27.length){console.error('\nCONTRACT v2.7 FAIL — '+failedV27.length+' check(s) failed.');exitAfterFlush(1);}
  else {console.log('\nCONTRACT v2.7 PASS — Visual Contract v2.7 is machine-checkable.');exitAfterFlush(0);}
}
else if (c.schemaVersion===2.6){
  validateV2_2(c);
  validateV2_3(c);
  validateV2_4(c);
  validateV2_5(c);
  validateV2_6(c);
  const failedV26=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV26.length)+'/'+checks.length+' checks passed.');
  if(failedV26.length){console.error('\nCONTRACT v2.7 FAIL — '+failedV26.length+' check(s) failed.');exitAfterFlush(1);}
  else {console.log('\nCONTRACT v2.6 PASS — Visual Contract v2.6 is machine-checkable.');exitAfterFlush(0);}
}
else if (c.schemaVersion===2.5){
  validateV2_2(c);
  validateV2_3(c);
  validateV2_4(c);
  validateV2_5(c);
  validateV2_6(c);
  const failedV26=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV26.length)+'/'+checks.length+' checks passed.');
  if(failedV26.length){console.error('\nCONTRACT v2.6 FAIL — '+failedV26.length+' check(s) failed.');exitAfterFlush(1);}
  else {console.log('\nCONTRACT v2.6 PASS — Visual Contract v2.6 is machine-checkable.');exitAfterFlush(0);}
}
else if (c.schemaVersion===2.4){
  validateV2_2(c);
  validateV2_3(c);
  validateV2_4(c);
  validateV2_5(c);
  validateV2_6(c);
  const failedV26=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV26.length)+'/'+checks.length+' checks passed.');
  if(failedV26.length){console.error('\nCONTRACT v2.6 FAIL — '+failedV26.length+' check(s) failed.');exitAfterFlush(1);}
  else {console.log('\nCONTRACT v2.6 PASS — Visual Contract v2.6 is machine-checkable.');exitAfterFlush(0);}
}
else if (c.schemaVersion===2.3){
  validateV2_2(c);
  validateV2_3(c);
  validateV2_4(c);
  validateV2_5(c);
  validateV2_6(c);
  const failedV26=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV26.length)+'/'+checks.length+' checks passed.');
  if(failedV26.length){console.error('\nCONTRACT v2.6 FAIL — '+failedV26.length+' check(s) failed.');exitAfterFlush(1);}
  else {console.log('\nCONTRACT v2.6 PASS — Visual Contract v2.6 is machine-checkable.');exitAfterFlush(0);}
}
else if (c.schemaVersion===2.2){
  validateV2_2(c);
  validateV2_3(c);
  validateV2_4(c);
  validateV2_5(c);
  validateV2_6(c);
  const failedV26=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV26.length)+'/'+checks.length+' checks passed.');
  if(failedV26.length){console.error('\nCONTRACT v2.6 FAIL — '+failedV26.length+' check(s) failed.');exitAfterFlush(1);}
  else {console.log('\nCONTRACT v2.6 PASS — Visual Contract v2.6 is machine-checkable.');exitAfterFlush(0);}
}
else if (c.schemaVersion===2.1){
  validateV2_1(c);
  const failedV21=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV21.length)+'/'+checks.length+' checks passed.');
  if(failedV21.length){console.error('\nCONTRACT v2.1 FAIL — '+failedV21.length+' check(s) failed.');exitAfterFlush(1);}
  else {console.log('\nCONTRACT v2.1 PASS — Visual Contract v2.1 is machine-checkable.');exitAfterFlush(0);}
}
else if(c.schemaVersion===2){
  validateV2(c);
  const failedV2=checks.filter(x=>!x.ok);
  console.log('\\n'+(checks.length-failedV2.length)+'/'+checks.length+' checks passed.');
  if(failedV2.length){console.error('\\nCONTRACT v2 FAIL — '+failedV2.length+' check(s) failed.');exitAfterFlush(1);}
  else {console.log('\\nCONTRACT v2 PASS — Visual Contract v2 is machine-checkable.');exitAfterFlush(0);}
}
else if(c.schemaVersion!==undefined&&c.schemaVersion!==1.2&&c.schemaVersion!=='1.2'){
  console.error('FAIL  unsupported Visual Contract schemaVersion='+c.schemaVersion+'; supported: 1.2, 2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7');
  exitAfterFlush(1);
} else {
// --- required top-level fields (schema: all required, no extra keys) ---
const REQUIRED = ['thesis', 'feeling', 'visitorJob', 'primaryAction', 'mustNotDo',
  'hardestConstraint', 'palette', 'type', 'hero', 'sections', 'spacing',
  'imagery', 'interactions', 'banList', 'antiDefault', 'aestheticRisk',
  'signatureElement', 'operatorApproval', 'cta', 'text', 'motion'];
// Optional metadata fields the schema permits (schemaVersion / project /
// brief). Anything else at the top level is a typo or a field the validator
// does not know how to check, and fails.
const OPTIONAL_META = ['schemaVersion', 'project', 'brief'];
for (const f of REQUIRED) {
  check(`field present: ${f}`, f in c);
}
for (const k of Object.keys(c)) {
  check(`no unexpected top-level field: ${k}`, REQUIRED.includes(k) || OPTIONAL_META.includes(k));
}

// --- schema version (v1.2) ---
check('schemaVersion is 1.2 (migrate older contracts)',
  c.schemaVersion === 1.2 || c.schemaVersion === '1.2',
  `schemaVersion=${c.schemaVersion}`);

// --- one-line fields ---
check('thesis is one sentence (>= 10 chars)', nonEmptyString(c.thesis, 10));
check('feeling present', nonEmptyString(c.feeling, 3));
check('visitorJob present', nonEmptyString(c.visitorJob, 3));
check('primaryAction present', nonEmptyString(c.primaryAction, 3));
check('mustNotDo present', nonEmptyString(c.mustNotDo, 3));
check('hardestConstraint present', nonEmptyString(c.hardestConstraint, 3));
check('aestheticRisk is one justified risk (>= 10 chars)', nonEmptyString(c.aestheticRisk, 10));
check('signatureElement present (>= 5 chars)', nonEmptyString(c.signatureElement, 5));

// --- palette: tokens + contrast ---
if (!isPlainObject(c.palette)) {
  check('palette is an object', false);
} else {
  const tokens = c.palette.tokens;
  check('palette.tokens is an array of >= 2', Array.isArray(tokens) && tokens.length >= 2);
  if (Array.isArray(tokens)) {
    tokens.forEach((t, i) => {
      check(`palette.tokens[${i}] has name + role + valid hex`,
        isPlainObject(t) && nonEmptyString(t.name) && nonEmptyString(t.role) && HEX_RE.test(t.hex ?? ''));
    });
    const hexes = tokens.map((t) => t?.hex).filter(Boolean);
    check('palette.tokens hexes are unique', new Set(hexes.map((h) => h.toLowerCase())).size === hexes.length,
      hexes.length ? '' : 'no tokens to check');
  }

  const contrast = c.palette.contrast;
  check('palette.contrast is a non-empty array', Array.isArray(contrast) && contrast.length >= 1);
  if (Array.isArray(contrast)) {
    contrast.forEach((pair, i) => {
      const label = `palette.contrast[${i}]`;
      const base = `${label} (${pair?.text ?? '?'} on ${pair?.backgroundAsRendered ?? '?'})`;
      if (!isPlainObject(pair)) { check(`${base} is an object`, false); return; }
      // Colour fields may carry a name/note alongside the hex ("paper
      // #F6F1E7", "pine #123524"). The hex is extracted and is what gets
      // recomputed — a field with no hex at all fails.
      const textHex = normaliseHex(pair.text);
      const bgHex = normaliseHex(pair.background);
      check(`${base}: text contains a hex`, textHex !== null, textHex ?? 'no hex in text field');
      check(`${base}: background contains a hex`, bgHex !== null, bgHex ?? 'no hex in background field');
      // backgroundAsRendered is REQUIRED and must carry a real hex. It may
      // carry a short note in parentheses, e.g. "#2B1D12 (darkest gradient stop)".
      const rendered = normaliseHex(pair.backgroundAsRendered);
      check(`${base}: backgroundAsRendered present with a hex`, rendered !== null,
        rendered ? '' : 'missing or unparseable — a token hex is not a rendered background');
      if (rendered && bgHex) {
        const same = rendered === bgHex;
        check(`${base}: backgroundAsRendered ${same ? 'equals' : 'differs from'} nominal background`,
          true, same ? 'flat background — equal is correct here' : 'rendered background stated (gradient stop / panel over photo)');
      }
      // size may carry a note ("large (display headline)"); the threshold
      // comes from the leading word.
      const sizeKind = typeof pair.size === 'string' && pair.size.startsWith('large') ? 'large'
        : typeof pair.size === 'string' && pair.size.startsWith('normal') ? 'normal' : null;
      check(`${base}: size starts with normal|large`, sizeKind !== null, `size=${pair.size}`);
      const threshold = sizeKind === 'large' ? 3 : 4.5;
      if (rendered && textHex && sizeKind) {
        const computed = contrastRatio(textHex, rendered);
        const raw = contrastRatioRaw(textHex, rendered);
        const claimed = typeof pair.ratio === 'number' ? pair.ratio : NaN;
        check(`${base}: claimed ratio ${claimed} matches recomputed ${computed}`,
          Math.abs(computed - claimed) <= 0.05,
          `recomputed ${computed}:1 from ${textHex} on ${rendered}`);
        check(`${base}: ratio ${computed}:1 >= ${threshold}:1 (${sizeKind})`,
          raw >= threshold, raw >= threshold ? '' : `below WCAG AA for ${sizeKind} text — unrounded ${raw.toFixed(5)}:1`);
        check(`${base}: pass flag matches the threshold`,
          pair.pass === (raw >= threshold),
          pair.pass ? 'claims pass' : 'claims fail');
      } else {
        check(`${base}: ratio recomputable`, false, 'bad hex in text/backgroundAsRendered or bad size');
      }
    });
  }
}

// --- type ---
if (!isPlainObject(c.type)) {
  check('type is an object', false);
} else {
  check('type.families has 1–2 families',
    Array.isArray(c.type.families) && c.type.families.length >= 1 && c.type.families.length <= 2,
    Array.isArray(c.type.families) ? `${c.type.families.length} families` : 'not an array');
  check('type.bodyMinPx >= 15', typeof c.type.bodyMinPx === 'number' && c.type.bodyMinPx >= 15,
    `bodyMinPx=${c.type.bodyMinPx}`);
  check('type.labelMinPx >= 11', typeof c.type.labelMinPx === 'number' && c.type.labelMinPx >= 11,
    `labelMinPx=${c.type.labelMinPx}`);
  if (isPlainObject(c.type.scale)) {
    check('type.scale.basePx > 0', typeof c.type.scale.basePx === 'number' && c.type.scale.basePx > 0);
    check('type.scale.ratio > 1', typeof c.type.scale.ratio === 'number' && c.type.scale.ratio > 1);
  } else {
    check('type.scale is an object', false);
  }
}

// --- hero ---
if (!isPlainObject(c.hero)) {
  check('hero is an object', false);
} else {
  check('hero.framing is one of the five framings',
    HERO_FRAMINGS.includes(c.hero.framing), `framing=${c.hero.framing}`);
  check('hero.desktopComposition present (>= 10 chars)', nonEmptyString(c.hero.desktopComposition, 10));
  check('hero.mobileComposition present and independent (>= 10 chars)',
    nonEmptyString(c.hero.mobileComposition, 10));
  check('hero.mobileComposition differs from desktopComposition',
    c.hero.mobileComposition !== c.hero.desktopComposition,
    c.hero.mobileComposition === c.hero.desktopComposition
      ? 'identical to desktop — mobile must be a re-composition, not a stack'
      : 'mobile re-composition stated');
  // v1.1 — verdict-driven hero gates (owner's 10 pairwise verdicts, 2026-12-01):
  // the hero decides (first impression = 50%), it must not be crowded, and
  // short evidence text directly below it builds trust.
  check('hero.evidence is short evidence text below the hero (10–140 chars)',
    typeof c.hero.evidence === 'string' && c.hero.evidence.trim().length >= 10
    && c.hero.evidence.trim().length <= 140,
    typeof c.hero.evidence === 'string' ? `"${c.hero.evidence}" (${c.hero.evidence.trim().length} chars)` : 'missing');
  check('hero.visualSubject states what the hero visual depicts (>= 3 chars)',
    nonEmptyString(c.hero.visualSubject, 3),
    typeof c.hero.visualSubject === 'string' ? `"${c.hero.visualSubject}"` : 'missing');
  check('hero.maxElements is a crowding budget (integer 1–10)',
    Number.isInteger(c.hero.maxElements) && c.hero.maxElements >= 1 && c.hero.maxElements <= 10,
    `maxElements=${c.hero.maxElements}`);
}

// --- CTA hierarchy (v1.1) ---
if (!isPlainObject(c.cta)) {
  check('cta is an object', false);
} else {
  check('cta.primary is the primary CTA text as rendered (>= 3 chars)',
    nonEmptyString(c.cta.primary, 3), typeof c.cta.primary === 'string' ? `"${c.cta.primary}"` : 'missing');
  check('cta.placement puts the primary CTA in/just under the hero (>= 3 chars)',
    nonEmptyString(c.cta.placement, 3), typeof c.cta.placement === 'string' ? `"${c.cta.placement}"` : 'missing');
}

// --- text discipline (v1.1) ---
if (!isPlainObject(c.text)) {
  check('text is an object', false);
} else {
  check('text.maxWordsPerSection is a cap (20–300 words)',
    typeof c.text.maxWordsPerSection === 'number' && c.text.maxWordsPerSection >= 20
    && c.text.maxWordsPerSection <= 300,
    `maxWordsPerSection=${c.text.maxWordsPerSection}`);
}

// --- motion budget (v1.2) ---
// The owner's 7/10 verdict on Roda Pagi named motion as the deciding gap,
// and the motion pass then shipped a real defect: the hero photo, scaled
// 1.18 for parallax, overflowed its figure past the gradient scrim and
// showed a bright strip behind the hero text (found by the owner at
// 1920px). These checks make the motion decision machine-checkable.
const MOTION_LIBS = ['gsap', 'css-only', 'vanilla-js', 'none'];
if (!isPlainObject(c.motion)) {
  check('motion is an object', false);
} else {
  const m = c.motion;
  check('motion.library is gsap | css-only | vanilla-js | none',
    MOTION_LIBS.includes(m.library), `library=${m.library}`);
  check('motion.files is an array',
    Array.isArray(m.files), Array.isArray(m.files) ? `${m.files.length} file(s)` : 'not an array');
  if (Array.isArray(m.files)) {
    // Files are relative to the example directory (the contract's own
    // directory), and must be local: a URL is a CDN dependency, and this
    // system ships zero external requests.
    const exampleDir = dirname(resolve(contractPath));
    m.files.forEach((f, i) => {
      const isUrl = typeof f === 'string' && (/^https?:\/\//i.test(f) || f.startsWith('//'));
      check(`motion.files[${i}] is a local path (no CDN URL)`, nonEmptyString(f) && !isUrl, `"${f}"`);
      if (nonEmptyString(f) && !isUrl) {
        check(`motion.files[${i}] exists on disk`, existsSync(join(exampleDir, f)), join(exampleDir, f));
      }
    });
  }
  check('motion.heroLoadInMs is an integer 0–1200 (QA settles 1200ms before measuring)',
    Number.isInteger(m.heroLoadInMs) && m.heroLoadInMs >= 0 && m.heroLoadInMs <= 1200,
    `heroLoadInMs=${m.heroLoadInMs}`);
  check('motion.revealCount is an integer >= 0',
    Number.isInteger(m.revealCount) && m.revealCount >= 0, `revealCount=${m.revealCount}`);
  check('motion.parallaxPct is an integer 0–10',
    Number.isInteger(m.parallaxPct) && m.parallaxPct >= 0 && m.parallaxPct <= 10,
    `parallaxPct=${m.parallaxPct}`);
  check('motion.parallaxCentred is true when parallaxPct > 0 (one-way drift leaves a bare band)',
    m.parallaxPct === 0 || m.parallaxCentred === true,
    `parallaxPct=${m.parallaxPct}, parallaxCentred=${m.parallaxCentred}`);
  check('motion.parallaxOversizePct covers the drift (oversizePct >= parallaxPct)',
    Number.isInteger(m.parallaxOversizePct) && m.parallaxOversizePct >= 0
    && m.parallaxOversizePct >= (m.parallaxPct ?? 0),
    `parallaxOversizePct=${m.parallaxOversizePct}, parallaxPct=${m.parallaxPct}`);
  check('motion.reducedMotion is true',
    m.reducedMotion === true, `reducedMotion=${m.reducedMotion}`);
  // A build with library "none" must declare no motion at all — otherwise
  // the declaration is a lie by omission.
  if (m.library === 'none') {
    check('motion.library "none" means no motion declared (no files, no load-in, no reveals, no parallax)',
      (Array.isArray(m.files) && m.files.length === 0) && m.heroLoadInMs === 0
      && m.revealCount === 0 && m.parallaxPct === 0,
      `files=${m.files?.length ?? '?'}, heroLoadInMs=${m.heroLoadInMs}, revealCount=${m.revealCount}, parallaxPct=${m.parallaxPct}`);
  }
  // The reduced-motion guard must exist in the built page, not just in the
  // declaration. The page sits next to the contract (index.html in the
  // example directory). A build with no motion at all still carries the
  // guard — one media query — because hover transitions count as motion.
  const pagePath = join(dirname(resolve(contractPath)), 'index.html');
  let pageSrc = '';
  try { pageSrc = readFileSync(pagePath, 'utf8'); } catch { /* handled below */ }
  check('built index.html contains a prefers-reduced-motion guard',
    pageSrc.includes('prefers-reduced-motion'),
    pageSrc
      ? (pageSrc.includes('prefers-reduced-motion') ? 'guard present in index.html' : 'index.html read — the guard string is not in it')
      : `index.html not found next to the contract (${pagePath})`);
}

// --- sections: every section needs a visualIdea ---
if (!Array.isArray(c.sections) || c.sections.length < 1) {
  check('sections is a non-empty array', false);
} else {
  c.sections.forEach((s, i) => {
    const ok = isPlainObject(s) && nonEmptyString(s.name) && nonEmptyString(s.purpose, 3)
      && nonEmptyString(s.visualIdea, 5);
    check(`sections[${i}] (${s?.name ?? '?'}) has a named visualIdea`,
      ok, ok ? `"${s.visualIdea}"` : 'a section with no idea defaults to the card grid — flagged');
  });
  // v1.1 — monotony check (owner verdict 10): two sections sharing one
  // visual idea are the same section twice. Each idea must be distinct.
  const ideas = c.sections.map((s) => (s?.visualIdea ?? '').trim().toLowerCase()).filter(Boolean);
  check('sections visualIdea values are all distinct (no repeated idea = no monotony)',
    new Set(ideas).size === ideas.length,
    ideas.length ? `${ideas.length} ideas, ${new Set(ideas).size} distinct` : 'no ideas to check');
}

// --- spacing ---
if (!isPlainObject(c.spacing)) {
  check('spacing is an object', false);
} else {
  check('spacing.minSideGutterPx >= 16 at <=390px',
    typeof c.spacing.minSideGutterPx === 'number' && c.spacing.minSideGutterPx >= 16,
    `minSideGutterPx=${c.spacing.minSideGutterPx}`);
  check('spacing.maxLineLengthChars is a number <= 90',
    typeof c.spacing.maxLineLengthChars === 'number' && c.spacing.maxLineLengthChars > 0
    && c.spacing.maxLineLengthChars <= 90, `maxLineLengthChars=${c.spacing.maxLineLengthChars}`);
}

// --- imagery ---
if (!Array.isArray(c.imagery)) {
  check('imagery is an array', false);
} else {
  c.imagery.forEach((img, i) => {
    check(`imagery[${i}] has source + rights + crop + localFile + loadEvidence`,
      isPlainObject(img) && ['source', 'rights', 'crop', 'localFile', 'loadEvidence']
        .every((f) => nonEmptyString(img[f])));
    // v1.1 — kind must be declared (photo | illustration | svg). The check
    // verifies honesty, not that a photo exists: an all-SVG build passes
    // with the gap stated in the open, so the operator sees it at approval.
    check(`imagery[${i}] declares kind (photo | illustration | svg)`,
      isPlainObject(img) && ['photo', 'illustration', 'svg'].includes(img.kind),
      `kind=${img?.kind ?? 'missing'}`);
  });
  // Note: an all-SVG build passes the kind check with the gap stated in the
  // open (kind: svg on every entry). The gap is a commercial fact, not a
  // contract failure — see archive/docs/baseline-score.md. A photo would be required
  // for a sellable build, and the operator sees "svg only" at approval time.
}

// --- interactions ---
if (!Array.isArray(c.interactions)) {
  check('interactions is an array', false);
} else {
  c.interactions.forEach((it, i) => {
    check(`interactions[${i}] (${it?.name ?? '?'}) has purpose + expectedBehaviour + reducedMotion`,
      isPlainObject(it) && nonEmptyString(it.name) && nonEmptyString(it.purpose, 3)
      && nonEmptyString(it.expectedBehaviour, 3) && nonEmptyString(it.reducedMotion));
  });
}

// --- ban list + anti-default ---
check('banList is a non-empty array', Array.isArray(c.banList) && c.banList.length >= 1,
  Array.isArray(c.banList) ? `${c.banList.length} bans` : 'not an array');
if (isPlainObject(c.antiDefault)) {
  check('antiDefault.genericDefault present (>= 10 chars)', nonEmptyString(c.antiDefault.genericDefault, 10));
  check('antiDefault.whatChanged present (>= 10 chars)', nonEmptyString(c.antiDefault.whatChanged, 10));
} else {
  check('antiDefault is an object', false);
}

// --- operator approval ---
if (!isPlainObject(c.operatorApproval)) {
  check('operatorApproval is an object', false);
} else {
  check('operatorApproval.by present', nonEmptyString(c.operatorApproval.by));
  check('operatorApproval.date is YYYY-MM-DD',
    typeof c.operatorApproval.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.operatorApproval.date));
  check('operatorApproval.version present', nonEmptyString(c.operatorApproval.version));
}

// -------------------------------------------------------------------- verdict
const failed = checks.filter((x) => !x.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed.`);
if (failed.length) {
  console.error(`\nCONTRACT FAIL — ${failed.length} check(s) failed. Fix the contract and re-run.`);
  exitAfterFlush(1);
} else {
  console.log('\nCONTRACT PASS — the direction is machine-checkable. The operator approval on this file is the direction approval.');
}
} // end of the v1.2 else branch (see the version dispatch above)
