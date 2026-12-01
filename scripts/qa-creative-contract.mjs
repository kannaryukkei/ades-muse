#!/usr/bin/env node
/**
 * qa-creative-contract.mjs — ADES-Muse v1
 *
 * Validates a Visual Contract JSON file against the rules in
 * schemas/visual-contract.schema.json, WITHOUT importing ajv (hand-rolled,
 * zero dependencies). The schema file is the human-readable declaration;
 * this script is the executable enforcement of the same rules.
 *
 * Every palette.contrast ratio is RECOMPUTED from the hex values using the
 * WCAG relative-luminance formula. The recomputed ratio is the authority:
 * a claimed ratio that disagrees with the recomputed one fails, and a pair
 * below its size threshold (normal >= 4.5:1, large >= 3:1) fails.
 *
 * Usage: node scripts/qa-creative-contract.mjs <contract.json>
 * Exit 0 only if every check passes; exit 1 otherwise.
 */

import { existsSync, readFileSync } from 'node:fs';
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

/** WCAG contrast ratio, rounded to 2 decimals. */
function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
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
      if(valid){const actual=contrastRatio(fg,rendered), threshold=kind==='large'?3:4.5;
        check('v2 contrast ' + i + ' claimed ratio matches ' + actual, Math.abs(actual-p.ratio)<=0.05);
        check('v2 contrast ' + i + ' meets WCAG AA', actual>=threshold && p.pass===(actual>=threshold));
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

if(c.schemaVersion===2){
  validateV2(c);
  const failedV2=checks.filter(x=>!x.ok);
  console.log('\\n'+(checks.length-failedV2.length)+'/'+checks.length+' checks passed.');
  if(failedV2.length){console.error('\\nCONTRACT v2 FAIL — '+failedV2.length+' check(s) failed.');process.exit(1);}
  console.log('\\nCONTRACT v2 PASS — Visual Contract v2 is machine-checkable.');
  process.exit(0);
}
if(c.schemaVersion!==undefined&&c.schemaVersion!==1.2&&c.schemaVersion!=='1.2'){
  console.error('FAIL  unsupported Visual Contract schemaVersion='+c.schemaVersion+'; supported: 1.2, 2');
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
        const claimed = typeof pair.ratio === 'number' ? pair.ratio : NaN;
        check(`${base}: claimed ratio ${claimed} matches recomputed ${computed}`,
          Math.abs(computed - claimed) <= 0.05,
          `recomputed ${computed}:1 from ${textHex} on ${rendered}`);
        check(`${base}: ratio ${computed}:1 >= ${threshold}:1 (${sizeKind})`,
          computed >= threshold, computed >= threshold ? '' : `below WCAG AA for ${sizeKind} text`);
        check(`${base}: pass flag matches the threshold`,
          pair.pass === (computed >= threshold),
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
  // contract failure — see docs/baseline-score.md. A photo would be required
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
