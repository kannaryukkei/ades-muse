#!/usr/bin/env node
/**
 * qa-creative-contract.mjs — ADES-Muse v2.2 (frozen)
 *
 * Validates a Visual Contract JSON file against the frozen v1.2–v2.2 rules
 * (human-readable schemas in archive/schemas/), WITHOUT importing ajv (hand-rolled,
 * zero dependencies). The schema file is the human-readable declaration;
 * this script is the executable enforcement of the same rules.
 *
 * Every palette.contrast ratio is RECOMPUTED from the hex values using the
 * WCAG relative-luminance formula. The recomputed ratio is the authority:
 * a claimed ratio that disagrees with the recomputed one fails, and a pair
 * below its size threshold (normal >= 4.5:1, large >= 3:1) fails.
 *
 * Usage: node scripts/qa-creative-contract.mjs <contract.json> [--assets-manifest <manifest.json>]
 * Exit 0 only if every check passes; exit 1 otherwise.
 *
 * The validator dispatches on schemaVersion: 1.2 -> the v1.2 branch below,
 * 2 -> validateV2(), 2.1 -> validateV2_1() (v2 concepts + restored v1.2
 * gates), 2.2 -> validateV2_2() (v2.1 + external CDN dependencies with mandatory fallbacks). --assets-manifest supplies {filename: bytes} evidence for binary
 * images when the run cannot see them on disk (see validateV2_1).
 */

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const HEX_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;
const HERO_FRAMINGS = ['full-bleed-photo', 'immersive-image', 'editorial-asymmetric', 'text-led', 'interaction-led'];

const checks = []; // { name, ok, detail }
function check(name, ok, detail = '') {
  checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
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

// ---------------------------------------------------------------------- main
const [,, contractPath] = process.argv;
if (!contractPath) {
  console.error('Usage: node scripts/qa-creative-contract.mjs <contract.json>');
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
    console.error('Usage: node scripts/qa-creative-contract.mjs <contract.json> [--assets-manifest <manifest.json>]');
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
function validateV2_2(c) {
  const REQUIRED_V22 = ['thesis', 'feeling', 'visitorJob', 'primaryAction', 'mustNotDo',
    'hardestConstraint', 'palette', 'type', 'hero', 'sections', 'spacing',
    'imagery', 'interactions', 'banList', 'antiDefault', 'aestheticRisk',
    'signatureElement', 'operatorApproval', 'text', 'motion',
    'schemaVersion', 'project', 'brief',
    'stance', 'loadBearingIdea', 'majorDecisions', 'precommitmentPredictions', 'external'];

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
  for (const k of Object.keys(c)) check(`no unexpected top-level field: ${k}`, REQUIRED_V22.includes(k));
  check('schemaVersion is exactly 2.2', c.schemaVersion === 2.2, `schemaVersion=${c.schemaVersion}`);
  // The one relocation: a top-level cta is a v1.2 leftover and fails loudly,
  // so a half-migrated contract can never pass as v2.2.
  check('no top-level cta object (CTA lives at hero.primaryCTA in v2.2)',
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
    check('type.families has 1–2 families', Array.isArray(c.type.families) && c.type.families.length >= 1 && c.type.families.length <= 2);
    check('type.bodyMinPx >= 15', typeof c.type.bodyMinPx === 'number' && c.type.bodyMinPx >= 15);
    check('type.labelMinPx >= 11', typeof c.type.labelMinPx === 'number' && c.type.labelMinPx >= 11);
    check('type.scale is valid', isPlainObject(c.type.scale) && c.type.scale.basePx > 0 && c.type.scale.ratio > 1);
  }

  // --- hero: v1.2 gates (restored) + v2 asset fields + canonical CTA (v2.2) ---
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
  if (!isPlainObject(c.text)) check('text is an object', false);
  else check('text.maxWordsPerSection is a cap (20–300 words)',
    typeof c.text.maxWordsPerSection === 'number' && c.text.maxWordsPerSection >= 20 && c.text.maxWordsPerSection <= 300,
    `maxWordsPerSection=${c.text.maxWordsPerSection}`);

  // --- motion budget (v1.2 branch, restored — incl. the parallax rules) ---
  const MOTION_LIBS_V22 = ['gsap', 'css-only', 'vanilla-js', 'none'];
  if (!isPlainObject(c.motion)) check('motion is an object', false);
  else {
    const m = c.motion;
    check('motion.library is gsap | css-only | vanilla-js | none', MOTION_LIBS_V22.includes(m.library));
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
    check('sections visualIdea values are all distinct (no monotony)', new Set(ideas).size === ideas.length);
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
    check('antiDefault.genericDefault present (>= 10 chars)', nonEmptyString(c.antiDefault.genericDefault, 10));
    check('antiDefault.whatChanged present (>= 10 chars)', nonEmptyString(c.antiDefault.whatChanged, 10));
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
  const EXTERNAL_KINDS = ['js', 'font', 'css', 'image', 'other'];
  const FALLBACK_KINDS = ['local-file', 'system-font', 'degrades-gracefully'];
  // Which fallback kind each dependency kind allows (design table,
  // §Fallback kinds). A js dependency with a system-font fallback is not
  // a fallback.
  const FALLBACK_FITS = { js: ['local-file'], css: ['local-file'], image: ['local-file'], font: ['system-font'], other: ['degrades-gracefully'] };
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
    check(`${label}.kind is js|font|css|image|other`,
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
        check(`${label}.page CSS has a generic fallback for that family`, re.test(pageSrc), `family=${family}`);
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

if (c.schemaVersion===2.2){
  validateV2_2(c);
  const failedV22=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV22.length)+'/'+checks.length+' checks passed.');
  if(failedV22.length){console.error('\nCONTRACT v2.2 FAIL — '+failedV22.length+' check(s) failed.');process.exit(1);}
  console.log('\nCONTRACT v2.2 PASS — Visual Contract v2.2 is machine-checkable.');
  process.exit(0);
}
if (c.schemaVersion===2.1){
  validateV2_1(c);
  const failedV21=checks.filter(x=>!x.ok);
  console.log('\n'+(checks.length-failedV21.length)+'/'+checks.length+' checks passed.');
  if(failedV21.length){console.error('\nCONTRACT v2.1 FAIL — '+failedV21.length+' check(s) failed.');process.exit(1);}
  console.log('\nCONTRACT v2.1 PASS — Visual Contract v2.1 is machine-checkable.');
  process.exit(0);
}
if(c.schemaVersion===2){
  validateV2(c);
  const failedV2=checks.filter(x=>!x.ok);
  console.log('\\n'+(checks.length-failedV2.length)+'/'+checks.length+' checks passed.');
  if(failedV2.length){console.error('\\nCONTRACT v2 FAIL — '+failedV2.length+' check(s) failed.');process.exit(1);}
  console.log('\\nCONTRACT v2 PASS — Visual Contract v2 is machine-checkable.');
  process.exit(0);
}
if(c.schemaVersion!==undefined&&c.schemaVersion!==1.2&&c.schemaVersion!=='1.2'){
  console.error('FAIL  unsupported Visual Contract schemaVersion='+c.schemaVersion+'; supported: 1.2, 2, 2.1, 2.2');
  process.exit(1);
}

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
  process.exit(1);
}
console.log('\nCONTRACT PASS — the direction is machine-checkable. The operator approval on this file is the direction approval.');
