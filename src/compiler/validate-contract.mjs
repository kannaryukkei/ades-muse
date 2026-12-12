/**
 * validate-contract.mjs — structural validation of a Visual Contract v2.7.
 *
 * Contract-only (no render): mirrors the schema (schemas/visual-contract-v2.7.schema.json)
 * and the checkable part of scripts/qa-creative-contract-v2.7.mjs. It does NOT
 * replace the repo validator — `ades build --validate` runs BOTH this check and
 * the repo validator against the generated site. Node stdlib only, zero deps.
 *
 * Deliberately STRICTER than the repo validator in one place: the repo validator
 * only checks "no unexpected TOP-LEVEL field", but the schema forbids extra keys
 * in every sub-object too (additionalProperties: false). This validator flags
 * extra keys anywhere (e.g. colorRoles.signalElements in the Fase 1 Roda Pagi
 * contract) so a contract that passes here also survives a future AJV check.
 *
 * Usage: validateContract(contract, { contractDir, assetsManifest, patternsDir, resourcesDir })
 * Fase 6A: optional `resources` — registry slugs validated against
 * data/resources/ when opts.resourcesDir is supplied; only status
 * "verified" passes. A pending or unknown resource fails validation.
 * Fase 7A: the same rule extends to resources the contract NEEDS without
 * declaring them — every pattern's `requiresResources`, the motion
 * settings (library gsap -> gsap + scrolltrigger; lenis.enabled -> lenis),
 * and a declared font dependency (-> google-fonts). Checked only when
 * BOTH opts.patternsDir and opts.resourcesDir are supplied, like the
 * declared-resources check.
 *   -> { ok, passes, failures: [{ check, detail }], total }
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { contrastRatio, contrastPasses, hexFromLabel } from './contrast.mjs';
import { isHex, sectionId, wordCount } from './util.mjs';

// Fase 6A: `resources` is the only OPTIONAL top-level field (schema v2.7).
// Everything else at the top level must be exactly the 32 required keys.
// Fase 12: `scaffold` joins it — an OPTIONAL top-level field naming which
// of the three page shapes the compiler renders ("monument" |
// "proof-first" | "narrative"). Absent = "monument" (the historic shape).
// It is optional, never required: Roda Pagi / Senja / Arunika contracts
// without it still validate exactly as before.
export const OPTIONAL_TOP_LEVEL = ['resources', 'scaffold'];

export const SCAFFOLDS = ['monument', 'proof-first', 'narrative'];

export const REQUIRED_TOP_LEVEL = [
  'aestheticRisk', 'antiDefault', 'banList', 'brief', 'colorRoles', 'external',
  'feeling', 'hardestConstraint', 'hero', 'imagery', 'interactions',
  'loadBearingIdea', 'majorDecisions', 'motion', 'mustNotDo', 'operatorApproval',
  'palette', 'patterns', 'precommitmentPredictions', 'primaryAction', 'project',
  'proof', 'rhythm', 'schemaVersion', 'sections', 'signatureElement', 'spacing',
  'stance', 'text', 'thesis', 'type', 'visitorJob',
];

const HERO_REQUIRED = [
  'framing', 'desktopComposition', 'mobileComposition', 'evidence', 'visualSubject',
  'maxElements', 'visualAssetPath', 'visualAssetType', 'visualAssetPurpose',
  'primaryCTA', 'h1Lines', 'highlightedLine', 'highlightColor', 'liveStatus',
  'actionColor', 'handoff', 'copy', 'focalPoint', 'photo',
];

const SECTION_REQUIRED = [
  'name', 'purpose', 'visualIdea', 'layoutPattern', 'kicker', 'sub',
  'maxEmptyFieldRatio', 'minComponents', 'minColumnBalance',
];

const LAYOUT_PATTERNS = new Set([
  'price-board', 'card-grid', 'option-widget', 'steps', 'gallery', 'timetable',
  'form', 'testimonials', 'faq', 'cta-band', 'marquee', 'reference-grid',
  'editorial-split', 'single-column', 'process', 'hero', 'proof-strip',
  'case-study',
]);

const MOTION_VOCABULARY = new Set([
  'zoom-through', 'pop-in', 'liquid-transition', 'count-up', 'particles',
  'mask-transition', 'kinetic-typography', 'shape-morph', 'shape-transition',
  'typewriter', 'flip', 'liquid-motion', 'line-draw', 'overshoot-easing', 'light-sweep',
]);

export function validateContract(c, opts = {}) {
  const failures = [];
  const passes = [];
  const check = (name, ok, detail = '') => {
    (ok ? passes : failures).push({ check: name, detail: String(detail ?? '') });
  };
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const hasMin = (v, n) => typeof v === 'string' && v.length >= n;

  // --- top level: exact 32 keys (+ optional resources, Fase 6A; schema additionalProperties: false) ---
  if (!isObj(c)) {
    return { ok: false, passes: [], failures: [{ check: 'contract is an object', detail: `got ${typeof c}` }], total: 1 };
  }
  const keys = Object.keys(c);
  const missing = REQUIRED_TOP_LEVEL.filter((k) => !(k in c));
  const extra = keys.filter((k) => !REQUIRED_TOP_LEVEL.includes(k) && !OPTIONAL_TOP_LEVEL.includes(k));
  check('top-level keys: exactly the 32 required v2.7 keys (+ optional resources)', missing.length === 0 && extra.length === 0,
    missing.length ? `missing: ${missing.join(', ')}` : extra.length ? `extra: ${extra.join(', ')}` : '32/32 (+resources)');
  check('schemaVersion is exactly 2.7', c.schemaVersion === 2.7, `schemaVersion=${c.schemaVersion}`);
  // Fase 12: scaffold, when declared, must be one of the three shapes
  // the compiler knows how to render. An unknown scaffold is a hard
  // fail — silently rendering the default shape would hide a typo.
  check('scaffold (optional): monument | proof-first | narrative',
    c.scaffold === undefined || SCAFFOLDS.includes(c.scaffold),
    `scaffold=${c.scaffold ?? '(absent → monument)'}`);

  // --- palette + contrast (recomputed, never trusted) ---
  const tokens = Array.isArray(c.palette?.tokens) ? c.palette.tokens : [];
  const tokenByHex = new Map(tokens.map((t) => [String(t.hex).toUpperCase(), t]));
  const tokenByName = new Map(tokens.map((t) => [t.name, t]));
  check('palette has >= 2 tokens with unique hex', tokens.length >= 2 && tokens.every((t) => isHex(t.hex))
    && new Set(tokens.map((t) => String(t.hex).toUpperCase())).size === tokens.length,
    `${tokens.length} tokens`);
  for (const pair of Array.isArray(c.palette?.contrast) ? c.palette.contrast : []) {
    const textHex = hexFromLabel(pair.text);
    const bgHex = hexFromLabel(pair.backgroundAsRendered);
    const ratio = contrastRatio(textHex, bgHex);
    const claimed = typeof pair.ratio === 'number' ? pair.ratio : NaN;
    const close = ratio !== null && Math.abs(ratio - claimed) <= 0.05;
    const thresholdOk = contrastPasses(ratio, pair.size);
    const flagOk = pair.pass === thresholdOk;
    check(`contrast ${pair.text} on ${pair.backgroundAsRendered}`,
      close && thresholdOk && flagOk,
      ratio === null ? 'unparseable hex' : `claimed ${claimed}, recomputed ${ratio.toFixed(2)}, ${pair.size}, pass=${pair.pass}`);
  }
  if (!Array.isArray(c.palette?.contrast) || c.palette.contrast.length < 1) {
    check('palette.contrast has >= 1 pair', false, 'no pairs declared');
  }

  // --- colorRoles ---
  const roles = isObj(c.colorRoles?.roles) ? c.colorRoles.roles : {};
  const roleValues = Object.values(roles);
  check('colorRoles: every palette token has exactly one role',
    tokens.length > 0 && tokens.every((t) => t.name in roles) && Object.keys(roles).length === tokens.length,
    `roles=${Object.keys(roles).join(',')}`);
  const signalTokens = tokens.filter((t) => roles[t.name] === 'signal');
  check('colorRoles: signalHex is the hex of a signal-role token',
    signalTokens.some((t) => String(t.hex).toUpperCase() === String(c.colorRoles?.signalHex ?? '').toUpperCase()),
    `signalHex=${c.colorRoles?.signalHex}`);
  check('colorRoles: at most 2 signal roles, >= 1 brand, >= 1 background',
    signalTokens.length <= 2 && roleValues.includes('brand') && roleValues.includes('background'),
    `signal=${signalTokens.length}, roles=${[...new Set(roleValues)].join(',')}`);
  check('colorRoles: signalMaxElements is 1..6 (system cap 6)',
    Number.isInteger(c.colorRoles?.signalMaxElements) && c.colorRoles.signalMaxElements >= 1 && c.colorRoles.signalMaxElements <= 6,
    `signalMaxElements=${c.colorRoles?.signalMaxElements}`);
  check('colorRoles: no extra keys (schema additionalProperties: false)',
    Object.keys(c.colorRoles ?? {}).sort().join(',') === 'roles,signalHex,signalMaxElements',
    `keys=${Object.keys(c.colorRoles ?? {}).join(',')}`);

  // --- hero ---
  const hero = isObj(c.hero) ? c.hero : {};
  const heroMissing = HERO_REQUIRED.filter((k) => !(k in hero));
  check('hero: all 19 required fields present', heroMissing.length === 0,
    heroMissing.length ? `missing: ${heroMissing.join(', ')}` : '19/19');
  check('hero.framing is a known framing', ['full-bleed-photo', 'immersive-image', 'editorial-asymmetric', 'text-led', 'interaction-led'].includes(hero.framing), `framing=${hero.framing}`);
  check('hero.desktopComposition differs from mobileComposition',
    hasMin(hero.desktopComposition, 10) && hasMin(hero.mobileComposition, 10) && hero.desktopComposition !== hero.mobileComposition, '');
  check('hero.maxElements is 1..20', Number.isInteger(hero.maxElements) && hero.maxElements >= 1 && hero.maxElements <= 20, `maxElements=${hero.maxElements}`);
  const h1Lines = Array.isArray(hero.h1Lines) ? hero.h1Lines : [];
  check('hero.h1Lines has >= 2 lines', h1Lines.length >= 2, `${h1Lines.length} lines`);
  const maxWords = hero.copy?.maxWordsPerLine;
  check('hero: every h1 line is <= copy.maxWordsPerLine words',
    Number.isInteger(maxWords) && maxWords >= 1 && maxWords <= 5
    && h1Lines.every((l) => wordCount(l) <= maxWords),
    h1Lines.map((l) => `${wordCount(l)}w`).join(', '));
  check('hero.highlightedLine is a valid line index',
    Number.isInteger(hero.highlightedLine) && hero.highlightedLine >= 0 && hero.highlightedLine < h1Lines.length,
    `highlightedLine=${hero.highlightedLine}`);
  check('hero.highlightColor is a palette token', tokenByHex.has(String(hero.highlightColor ?? '').toUpperCase()), `highlightColor=${hero.highlightColor}`);
  check('hero.actionColor is a palette token whose role mentions "action"',
    tokenByHex.has(String(hero.actionColor ?? '').toUpperCase())
    && /action/i.test(String(tokenByHex.get(String(hero.actionColor ?? '').toUpperCase())?.role ?? '')),
    `actionColor=${hero.actionColor}`);
  check('hero.actionColor differs from highlightColor',
    String(hero.actionColor ?? '').toUpperCase() !== String(hero.highlightColor ?? '').toUpperCase(), '');
  // Fase 3C (2026-12-11): the H1's kind must be DECLARED — "promise" or
  // "mood". A mood H1 attests false explicitly (a declaration, not a
  // failure) and must carry a moodNote saying why it is not a promise and
  // where the checkable claims live; a promise H1 attests true. Never attest
  // true for a mood line, and never rewrite the H1 into a promise just to
  // satisfy this gate when the brief forbids promises.
  check('hero.copy.kind is "promise" or "mood" (Fase 3C: a mood H1 must be declared, not silently unattested)',
    hero.copy?.kind === 'promise' || hero.copy?.kind === 'mood',
    `kind=${hero.copy?.kind ?? 'missing'} — declare whether the H1 is a customer promise or a mood line; a missing kind fails, it is not a default`);
  check('hero.copy.promisesAttested matches kind (true for promise, false for mood — the false is a declaration, not a failure)',
    (hero.copy?.kind === 'promise' && hero.copy?.promisesAttested === true)
      || (hero.copy?.kind === 'mood' && hero.copy?.promisesAttested === false),
    `kind=${hero.copy?.kind ?? 'missing'} promisesAttested=${hero.copy?.promisesAttested} — never attest true for a mood line`);
  check('hero.copy.moodNote explains the mood line when kind is "mood" (>= 20 chars)',
    hero.copy?.kind !== 'mood' || (typeof hero.copy?.moodNote === 'string' && hero.copy.moodNote.trim().length >= 20),
    hero.copy?.kind === 'mood'
      ? `moodNote=${typeof hero.copy?.moodNote === 'string' ? `${hero.copy.moodNote.trim().length} chars` : 'missing'} — say why the H1 is not a promise and where the checkable claims live (heroSub / evidence / rules)`
      : 'kind is not "mood" — no mood note required');
  check('hero.focalPoint: loud element is h1, maxLoudElements is 1',
    hero.focalPoint?.loudElement === 'h1' && hero.focalPoint?.maxLoudElements === 1, '');
  check('hero.photo.photoType is a known type with evidence >= 10 chars',
    ['humanMoment', 'interior', 'product', 'illustration', 'other'].includes(hero.photo?.photoType)
    && hasMin(hero.photo?.evidence, 10), `photoType=${hero.photo?.photoType}`);
  check('hero.evidence is 10..140 chars', typeof hero.evidence === 'string' && hero.evidence.length >= 10 && hero.evidence.length <= 140,
    `${(hero.evidence ?? '').length} chars`);
  check('hero.handoff.kind is none|static-proof|marquee|ticker',
    ['none', 'static-proof', 'marquee', 'ticker'].includes(hero.handoff?.kind), `handoff=${hero.handoff?.kind}`);
  if (isObj(hero.primaryCTA)) {
    const dest = hero.primaryCTA.destination ?? '';
    const sectionIds = new Set((Array.isArray(c.sections) ? c.sections : []).map((s) => sectionId(s.name)));
    sectionIds.add('utama');
    check('hero.primaryCTA destination anchor exists in the build',
      typeof dest === 'string' && (dest.startsWith('#') ? sectionIds.has(dest.slice(1)) : /^https?:\/\//.test(dest)),
      `destination=${dest}`);
  }

  // --- sections ---
  const sections = Array.isArray(c.sections) ? c.sections : [];
  check('sections has >= 1 entry', sections.length >= 1, `${sections.length} sections`);
  sections.forEach((s, i) => {
    const miss = SECTION_REQUIRED.filter((k) => !(k in s));
    check(`sections[${i}] "${s?.name ?? '?'}": all 9 required fields`, miss.length === 0,
      miss.length ? `missing: ${miss.join(', ')}` : '');
    check(`sections[${i}] layoutPattern is a known pattern`, LAYOUT_PATTERNS.has(s?.layoutPattern), `layoutPattern=${s?.layoutPattern}`);
    check(`sections[${i}] minComponents >= 3`, Number.isInteger(s?.minComponents) && s.minComponents >= 3, `minComponents=${s?.minComponents}`);
    check(`sections[${i}] maxEmptyFieldRatio is 0..0.6`, typeof s?.maxEmptyFieldRatio === 'number' && s.maxEmptyFieldRatio >= 0 && s.maxEmptyFieldRatio <= 0.6, '');
    check(`sections[${i}] minColumnBalance is 0.4..0.9`, typeof s?.minColumnBalance === 'number' && s.minColumnBalance >= 0.4 && s.minColumnBalance <= 0.9, '');
  });
  for (let i = 1; i < sections.length; i++) {
    check(`sections[${i - 1}] and [${i}] do not share a layoutPattern`,
      sections[i - 1]?.layoutPattern !== sections[i]?.layoutPattern,
      `${sections[i - 1]?.layoutPattern} vs ${sections[i]?.layoutPattern}`);
  }
  const ideas = sections.map((s) => s?.visualIdea);
  check('sections: visualIdea is distinct per section', new Set(ideas).size === ideas.length, '');

  // --- proof / rhythm ---
  const proof = isObj(c.proof) ? c.proof : {};
  check('proof.galleryMin >= 4', Number.isInteger(proof.galleryMin) && proof.galleryMin >= 4, `galleryMin=${proof.galleryMin}`);
  check('proof.faqMin >= 4', Number.isInteger(proof.faqMin) && proof.faqMin >= 4, `faqMin=${proof.faqMin}`);
  check('proof.processSection is a real section name',
    sections.some((s) => s?.name === proof.processSection), `processSection=${proof.processSection}`);
  if (Array.isArray(proof.namedPeople) && proof.namedPeople.length > 0) {
    check('proof.namedPeople entries have name + specialty >= 3 chars',
      proof.namedPeople.every((p) => hasMin(p?.name, 1) && hasMin(p?.specialty, 3)), '');
  } else {
    check('proof.namedPeople empty only with the v2.7 forbidden-by-brief exception',
      proof.namedPeopleForbiddenByBrief === true && hasMin(proof.namedPeopleOmissionReason, 20),
      'namedPeople is empty: needs namedPeopleForbiddenByBrief=true + omission reason >= 20 chars');
  }
  const jolt = isObj(c.rhythm?.jolt) ? c.rhythm.jolt : {};
  const joltIdx = sections.findIndex((s) => s?.name === jolt.section);
  check('rhythm.jolt.section is a section in the middle third',
    ['marquee', 'dark-slab', 'gallery'].includes(jolt.kind) && joltIdx >= Math.floor(sections.length / 3)
    && joltIdx <= Math.ceil((2 * sections.length) / 3) - 1,
    `jolt=${jolt.kind} @ "${jolt.section}" (index ${joltIdx} of ${sections.length})`);

  // --- type / text / spacing ---
  const type = isObj(c.type) ? c.type : {};
  check('type.families has 1..2 entries', Array.isArray(type.families) && type.families.length >= 1 && type.families.length <= 2, '');
  check('type.scale.basePx > 0 and ratio > 1', type.scale?.basePx > 0 && type.scale?.ratio > 1, '');
  check('type.bodyMinPx >= 15 and labelMinPx >= 11', type.bodyMinPx >= 15 && type.labelMinPx >= 11, '');
  check('type.displayWeight >= 800', Number.isInteger(type.displayWeight) && type.displayWeight >= 800, `displayWeight=${type.displayWeight}`);
  check('type.label is uppercase with letter-spacing >= 0.12em',
    type.label?.uppercase === true && typeof type.label?.letterSpacingEm === 'number' && type.label.letterSpacingEm >= 0.12,
    `letterSpacingEm=${type.label?.letterSpacingEm}`);
  check('text.maxWordsPerSection is 20..300', typeof c.text?.maxWordsPerSection === 'number' && c.text.maxWordsPerSection >= 20 && c.text.maxWordsPerSection <= 300, '');
  check('spacing.minSideGutterPx >= 16 and maxLineLengthChars <= 90',
    c.spacing?.minSideGutterPx >= 16 && c.spacing?.maxLineLengthChars > 0 && c.spacing?.maxLineLengthChars <= 90, '');

  // --- imagery / interactions / external (existence when a dir is given) ---
  const imagery = Array.isArray(c.imagery) ? c.imagery : [];
  check('imagery has >= 1 entry', imagery.length >= 1, `${imagery.length} images`);
  imagery.forEach((im, i) => {
    const miss = ['source', 'rights', 'crop', 'localFile', 'loadEvidence', 'role', 'assetType', 'subject', 'purpose', 'kind'].filter((k) => !(k in im));
    check(`imagery[${i}] has all 10 required fields`, miss.length === 0, miss.length ? `missing: ${miss.join(', ')}` : '');
    check(`imagery[${i}] localFile is a local path, not a URL`,
      typeof im?.localFile === 'string' && !/^https?:\/\//.test(im.localFile) && !im.localFile.startsWith('//'), `localFile=${im?.localFile}`);
  });
  check('interactions has >= 1 entry with name/purpose/reducedMotion',
    Array.isArray(c.interactions) && c.interactions.length >= 1
    && c.interactions.every((x) => hasMin(x?.name, 1) && hasMin(x?.purpose, 3) && hasMin(x?.reducedMotion, 1)), '');
  const deps = Array.isArray(c.external?.dependencies) ? c.external.dependencies : [];
  deps.forEach((d, i) => {
    check(`external.dependencies[${i}] url is https:// or // and fallback is valid`,
      (typeof d?.url === 'string' && (d.url.startsWith('https://') || d.url.startsWith('//')))
      && ['local-file', 'system-font', 'degrades-gracefully'].includes(d?.fallback?.kind)
      && hasMin(d?.fallback?.detail, 3), `url=${d?.url}`);
  });
  if (opts.contractDir) {
    const manifest = opts.assetsManifest ?? null;
    const binaryRe = /\.(jpg|jpeg|png|gif|webp|avif)$/i;
    imagery.forEach((im, i) => {
      const base = String(im.localFile).split('/').pop();
      let ok;
      if (binaryRe.test(base) && manifest) ok = typeof manifest[base] === 'number' && manifest[base] > 0;
      else if (binaryRe.test(base)) {
        try { ok = statSync(join(opts.contractDir, im.localFile)).size > 0; } catch { ok = false; }
      } else ok = existsSync(join(opts.contractDir, im.localFile));
      check(`imagery[${i}] file exists (${im.localFile})`, ok === true, ok === false ? 'missing on disk / in manifest' : '');
    });
    (Array.isArray(c.motion?.files) ? c.motion.files : []).forEach((f, i) => {
      // A CDN URL declared in external.dependencies with kind js is a
      // sanctioned motion file (same rule as the repo validator) — it has
      // no disk path to check; the URL-appears + fallback checks cover it.
      const isDeclaredCdn = /^https?:\/\//.test(f) && deps.some((d) => d?.url === f && d?.kind === 'js');
      check(`motion.files[${i}] exists on disk`, isDeclaredCdn || existsSync(join(opts.contractDir, f)), f);
    });
  }

  // --- motion (task-led, v2.7) ---
  const motion = isObj(c.motion) ? c.motion : {};
  check('motion.mode is none|selective', ['none', 'selective'].includes(motion.mode), `mode=${motion.mode}`);
  check('motion.rationale explains the choice (>= 20 chars)', hasMin(motion.rationale, 20), '');
  check('motion.reducedMotion is exactly true', motion.reducedMotion === true, '');
  check('motion.parallaxPct is 0..10', Number.isInteger(motion.parallaxPct) && motion.parallaxPct >= 0 && motion.parallaxPct <= 10, '');
  check('motion.parallaxOversizePct >= parallaxPct',
    Number.isInteger(motion.parallaxOversizePct) && motion.parallaxOversizePct >= (motion.parallaxPct ?? 0), '');
  check('motion.parallaxCentred is true when parallaxPct > 0',
    motion.parallaxPct === 0 || motion.parallaxCentred === true, '');
  check('motion.heroLoadInMs is 0..1200', Number.isInteger(motion.heroLoadInMs) && motion.heroLoadInMs >= 0 && motion.heroLoadInMs <= 1200, '');
  check('motion.lenis is off on touch and under reduced motion',
    motion.lenis?.disabledOnTouch === true && motion.lenis?.disabledOnReducedMotion === true, '');
  check('motion.webgl fallback is static-image when a library is used, none when not',
    (motion.webgl?.library === 'none' && motion.webgl?.fallback === 'none')
    || (motion.webgl?.library !== 'none' && motion.webgl?.fallback === 'static-image'),
    `webgl=${motion.webgl?.library}/${motion.webgl?.fallback}`);
  check('motion.budget values are in range',
    Number.isInteger(motion.budget?.maxPinnedSections) && motion.budget.maxPinnedSections >= 0 && motion.budget.maxPinnedSections <= 2
    && Number.isInteger(motion.budget?.maxWebGL) && motion.budget.maxWebGL >= 0 && motion.budget.maxWebGL <= 1
    && Number.isInteger(motion.budget?.maxHorizontalSections) && motion.budget.maxHorizontalSections >= 0 && motion.budget.maxHorizontalSections <= 1
    && Number.isInteger(motion.budget?.maxInteractionsPerSection) && motion.budget.maxInteractionsPerSection >= 0 && motion.budget.maxInteractionsPerSection <= 1
    && Number.isInteger(motion.budget?.maxSignatureElements) && motion.budget.maxSignatureElements >= 0 && motion.budget.maxSignatureElements <= 1, '');
  check('motion.rejected has >= 1 entry', Array.isArray(motion.rejected) && motion.rejected.length >= 1, '');
  const vocab = Array.isArray(motion.vocabulary) ? motion.vocabulary : [];
  check('motion.vocabulary names are from the v2.7 effect list',
    vocab.every((v) => MOTION_VOCABULARY.has(v)), vocab.filter((v) => !MOTION_VOCABULARY.has(v)).join(','));
  (Array.isArray(motion.interactions) ? motion.interactions : []).forEach((x, i) => {
    check(`motion.interactions[${i}] effect is in the declared vocabulary`,
      vocab.includes(x?.effect) && sections.some((s) => s?.name === x?.section), `effect=${x?.effect}`);
  });
  if (motion.mode === 'none') {
    check('motion.mode none: no techniques declared at all',
      (motion.patterns ?? []).length === 0 && vocab.length === 0 && (motion.interactions ?? []).length === 0
      && motion.signature === null && motion.library === 'none' && (motion.files ?? []).length === 0
      && motion.heroLoadInMs === 0 && motion.revealCount === 0 && motion.parallaxPct === 0
      && motion.lenis?.enabled === false && motion.webgl?.library === 'none' && motion.cssScrollDriven === false
      && motion.budget?.maxPinnedSections === 0 && motion.budget?.maxWebGL === 0 && motion.budget?.maxHorizontalSections === 0
      && motion.budget?.maxInteractionsPerSection === 0 && motion.budget?.maxSignatureElements === 0, '');
  } else if (motion.mode === 'selective') {
    const declared = (motion.patterns ?? []).length > 0 || vocab.length > 0 || (motion.interactions ?? []).length > 0
      || motion.signature !== null || motion.heroLoadInMs > 0 || motion.revealCount > 0 || motion.parallaxPct > 0
      || motion.lenis?.enabled === true || motion.webgl?.library !== 'none' || motion.cssScrollDriven === true;
    check('motion.mode selective: at least one technique is declared', declared, 'no technique declared');
    check('motion.signature budget matches the signature choice',
      (motion.signature === null && motion.budget?.maxSignatureElements === 0)
      || (motion.signature !== null && motion.budget?.maxSignatureElements === 1),
      `signature=${motion.signature === null ? 'null' : 'set'}, budget=${motion.budget?.maxSignatureElements}`);
  }
  // patterns exist in the library (only when a patterns dir is supplied)
  const patterns = Array.isArray(c.patterns) ? c.patterns : [];
  check('patterns has >= 3 entries with unique kebab-case names',
    patterns.length >= 3 && new Set(patterns.map((p) => p?.pattern)).size === patterns.length
    && patterns.every((p) => /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(p?.pattern ?? '') && hasMin(p?.source, 1)), '');
  if (opts.patternsDir) {
    let known = new Set();
    try {
      for (const f of readdirSync(opts.patternsDir)) if (f.endsWith('.json')) known.add(f.replace(/\.json$/, ''));
    } catch { /* dir missing -> every pattern fails below */ }
    patterns.forEach((p, i) => {
      check(`patterns[${i}] "${p?.pattern}" exists in data/patterns/`, known.has(p?.pattern), known.size === 0 ? 'patterns dir missing or empty' : '');
    });
  }

  // --- resources (Fase 6A): declared registry resources, license-verified only ---
  const resources = Array.isArray(c.resources) ? c.resources : null;
  check('resources (optional): if present, an array of {resource, use>=10} with unique slugs',
    c.resources === undefined || (Array.isArray(c.resources)
      && new Set(c.resources.map((r) => r?.resource)).size === c.resources.length
      && c.resources.every((r) => /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(r?.resource ?? '') && hasMin(r?.use, 10))), '');
  if (resources && opts.resourcesDir) {
    const known = new Map();
    try {
      for (const f of readdirSync(opts.resourcesDir)) {
        if (!f.endsWith('.json')) continue;
        try { known.set(f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(opts.resourcesDir, f), 'utf8'))); } catch { /* unreadable record -> unknown below */ }
      }
    } catch { /* dir missing -> every resource fails below */ }
    resources.forEach((r, i) => {
      const rec = known.get(r?.resource);
      check(`resources[${i}] "${r?.resource}" exists in data/resources/`, rec !== undefined, known.size === 0 ? 'resources dir missing or empty' : '');
      check(`resources[${i}] "${r?.resource}" is license-verified (status verified)`, rec?.status === 'verified', rec === undefined ? 'no such record' : `status=${rec.status}`);
    });
  }

  // --- Fase 7A: resources required by the patterns the contract uses ---
  // A pattern's requiresResources (data/patterns/<slug>.json) + the
  // contract's motion settings (library gsap -> gsap + scrolltrigger;
  // lenis.enabled -> lenis) + a declared font dependency (-> google-fonts)
  // must all resolve to license-verified registry records. Only when both
  // dirs are supplied (like the declared-resources check above); without
  // them the check is skipped, not failed.
  if (opts.patternsDir && opts.resourcesDir) {
    const patternReqs = new Map();
    try {
      for (const f of readdirSync(opts.patternsDir)) {
        if (!f.endsWith('.json')) continue;
        try {
          const rec = JSON.parse(readFileSync(join(opts.patternsDir, f), 'utf8'));
          patternReqs.set(f.replace(/\.json$/, ''), Array.isArray(rec.requiresResources) ? rec.requiresResources : []);
        } catch { /* unreadable pattern -> no requirements */ }
      }
    } catch { /* dir missing -> no pattern requirements */ }
    const registry = new Map();
    try {
      for (const f of readdirSync(opts.resourcesDir)) {
        if (!f.endsWith('.json')) continue;
        try { registry.set(f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(opts.resourcesDir, f), 'utf8'))); } catch { /* unreadable record -> unknown below */ }
      }
    } catch { /* dir missing -> every requirement fails below */ }
    const needed = new Map(); // slug -> via (first source wins)
    const need = (slug, via) => { if (!needed.has(slug)) needed.set(slug, via); };
    const usedPatterns = [
      ...patterns.map((p) => p?.pattern ?? p),
      ...((c.motion?.patterns ?? []).map((x) => x?.pattern ?? x)),
    ];
    for (const name of usedPatterns) {
      if (typeof name !== 'string') continue;
      for (const slug of (patternReqs.get(name) ?? [])) need(slug, `pattern "${name}"`);
    }
    if (c.motion?.library === 'gsap') { need('gsap', 'motion.library "gsap"'); need('scrolltrigger', 'motion.library "gsap"'); }
    if (c.motion?.lenis?.enabled === true) need('lenis', 'motion.lenis.enabled');
    if ((c.external?.dependencies ?? []).some((d) => d?.kind === 'font')) need('google-fonts', 'external font dependency');
    for (const [slug, via] of [...needed.entries()].sort()) {
      const rec = registry.get(slug);
      check(`required resource "${slug}" (via ${via}) exists in data/resources/`, rec !== undefined, registry.size === 0 ? 'resources dir missing or empty' : '');
      check(`required resource "${slug}" (via ${via}) is license-verified (status verified)`, rec?.status === 'verified', rec === undefined ? 'no such record' : `status=${rec.status}`);
    }
  }

  // --- decisions / predictions / approval / misc prose ---
  check('majorDecisions has 3..5 entries with all fields',
    Array.isArray(c.majorDecisions) && c.majorDecisions.length >= 3 && c.majorDecisions.length <= 5
    && c.majorDecisions.every((d) => hasMin(d?.decision, 5) && hasMin(d?.rejectedAlternative, 5)
      && ['timeless', 'trend', 'original', 'novel'].includes(d?.reasonClass) && hasMin(d?.reason, 5) && hasMin(d?.cost, 5) && hasMin(d?.mitigation, 5)), '');
  check('precommitmentPredictions has 2..3 entries with a VERIFIED-status passSignal',
    Array.isArray(c.precommitmentPredictions) && c.precommitmentPredictions.length >= 2 && c.precommitmentPredictions.length <= 3
    && c.precommitmentPredictions.every((p) => ['perception', 'comprehension', 'responsive'].includes(p?.dimension)
      && hasMin(p?.claim, 5) && hasMin(p?.viewport, 5) && hasMin(p?.passSignal, 5) && /VERIFIED/i.test(p.passSignal)), '');
  check('operatorApproval has by/date/version',
    hasMin(c.operatorApproval?.by, 1) && /^\d{4}-\d{2}-\d{2}$/.test(c.operatorApproval?.date ?? '') && hasMin(c.operatorApproval?.version, 1), '');
  for (const k of ['thesis', 'loadBearingIdea', 'aestheticRisk']) {
    check(`${k} is >= 10 chars`, hasMin(c[k], 10), '');
  }
  for (const k of ['brief', 'feeling', 'visitorJob', 'primaryAction', 'mustNotDo', 'hardestConstraint', 'signatureElement']) {
    check(`${k} is non-empty`, hasMin(c[k], k === 'brief' ? 1 : 3), '');
  }
  check('banList has >= 1 entry', Array.isArray(c.banList) && c.banList.length >= 1, '');
  check('antiDefault has genericDefault + whatChanged (>= 10 chars)',
    hasMin(c.antiDefault?.genericDefault, 10) && hasMin(c.antiDefault?.whatChanged, 10), '');
  check('stance has sourceTruth >= 10 chars + evidence class + for/against',
    hasMin(c.stance?.sourceTruth, 10) && ['USER-PROVIDED', 'VERIFIED', 'INFERRED'].includes(c.stance?.sourceTruthEvidence)
    && hasMin(c.stance?.for, 5) && hasMin(c.stance?.against, 5), '');

  return { ok: failures.length === 0, passes, failures, total: passes.length + failures.length };
}
