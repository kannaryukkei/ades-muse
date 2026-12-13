/**
 * validate-contract.mjs — structural validation of a Visual Contract v2.7.
 *
 * Contract-only (no render): mirrors the schema (schemas/visual-contract-v2.7.schema.json)
 * and the checkable part of scripts/qa-creative-contract-v2.7.mjs. It does NOT
 * replace the repo validator — `ades build --validate` runs BOTH this check and
 * the repo validator against the generated site. Node stdlib only, zero deps.
 *
 * Fase 14 (2026-12-12, QA_MAP §2/§3): the form gates are gone — closed
 * enums, caps, mandatory techniques and the exact-keys / additionalProperties
 * rules were DELETEd or DEMOTEd to warnings (see the per-site notes, each
 * citing its QA_MAP section). Unknown fields are warnings now, in BOTH this
 * validator and the repo validator. What stays hard: the universal gates
 * (contrast, working CTA/anchors, real files, reduced-motion, honest
 * declarations) and declaration-vs-declaration consistency.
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
 *   -> { ok, passes, failures: [{ check, detail }], warnings: [{ check, detail }], total }
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { contrastRatio, contrastPasses, hexFromLabel } from './contrast.mjs';
import { isHex, sectionId } from './util.mjs';

// Fase 6A: `resources` is the only OPTIONAL top-level field (schema v2.7).
// Fase 14 (QA_MAP §3): the "exactly the 32 required keys" rule is gone —
// unknown top-level fields are warnings now, not failures (see the top-level
// check in validateContract). REQUIRED_TOP_LEVEL is kept as the known-keys
// list (and as an export) for that warning.
// Fase 12: `scaffold` joins it — an OPTIONAL top-level field naming which
// of the three page shapes the compiler renders ("monument" |
// "proof-first" | "narrative"). It is optional, never required: Roda Pagi / Senja / Arunika contracts
// without it still validate exactly as before. Fase 14 (QA_MAP §2f): the
// scaffold value itself is declared freely now — the three names above are
// the shapes the compiler knows, not a closed enum.
// Fase 24 (D10): there is NO silent default scaffold. The comment that
// used to say "Absent = 'monument' (the historic shape)" was stale: since
// Fase 14 (C-01) a missing/unknown scaffold FAILS the build loudly in
// scaffoldFor() (src/compiler/compile.mjs) — it never silently renders
// the monument shape. This validator stays silent on absence (the loud
// failure lives at compile time, asserted by test/scaffold.test.mjs).
// Fase 24 (D1): `signatureElement` moved from REQUIRED_TOP_LEVEL to
// OPTIONAL_TOP_LEVEL — it is an optional field now (authority moved to
// `moment` / `motion.signature`); a contract without it is valid.
export const OPTIONAL_TOP_LEVEL = ['resources', 'scaffold', 'form', 'siteKind', 'signatureElement']; // 'form': C-20 form steps (compiler reads contract.form.steps); 'scaffold': C-01 (declared freely, not an enum gate); 'siteKind': kalibrasi gate per jenis situs (docs/qa/site-kind-calibration.md) — 'landing' | 'functional', tanpa deklarasi = landing; 'signatureElement': Fase 24 D1 (opsional, otoritas ke moment/motion.signature)

export const SCAFFOLDS = ['monument', 'proof-first', 'narrative', 'editorial-ledger']; // informational only (Fase 14 §2f: scaffold is declared freely, not an enum gate)

export const REQUIRED_TOP_LEVEL = [
  'aestheticRisk', 'antiDefault', 'banList', 'brief', 'colorRoles', 'external',
  'feeling', 'hardestConstraint', 'hero', 'imagery', 'interactions',
  'loadBearingIdea', 'majorDecisions', 'motion', 'mustNotDo', 'operatorApproval',
  'palette', 'patterns', 'precommitmentPredictions', 'primaryAction', 'project',
  'proof', 'rhythm', 'schemaVersion', 'sections', 'spacing',
  'stance', 'text', 'thesis', 'type', 'visitorJob',
];

// Fase 14 (QA_MAP §3): HERO_REQUIRED deleted with the hero 19-field check below.

// Fase 14 (QA_MAP §3): SECTION_REQUIRED deleted with the per-section 9-field check below.

// Fase 14 (QA_MAP §2b): LAYOUT_PATTERNS deleted with the layoutPattern enum below.

// Fase 14 (QA_MAP §2e): MOTION_VOCABULARY deleted with the vocabulary enum below.

export function validateContract(c, opts = {}) {
  const failures = [];
  const passes = [];
  const warnings = [];
  // Fase 14 (QA_MAP §0/§2): DEMOTE — a warning is recorded in `warnings`,
  // never in `failures`, and never changes `ok`. Only hard gates use check().
  const warn = (name, detail = '') => {
    warnings.push({ check: name, detail: String(detail ?? '') });
  };
  const check = (name, ok, detail = '') => {
    (ok ? passes : failures).push({ check: name, detail: String(detail ?? '') });
  };
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const hasMin = (v, n) => typeof v === 'string' && v.length >= n;

  // --- top level (Fase 14, QA_MAP §3) ---
  // DELETE the exact-32-keys hard gate + the additionalProperties:false
  // rule: an unknown top-level field is an extension, not a failure
  // (field tak dikenal = warning). Missing keys are still caught by the
  // per-area checks below (a missing hero fails the hero checks, a missing
  // palette fails the palette checks, ...); the fields whose gates were
  // deleted outright (patterns, rhythm, text, external) no longer fail
  // when absent — that is the intended effect of deleting their gates,
  // not a silent pass.
  if (!isObj(c)) {
    return { ok: false, passes: [], failures: [{ check: 'contract is an object', detail: `got ${typeof c}` }], warnings: [], total: 1 };
  }
  const keys = Object.keys(c);
  const extra = keys.filter((k) => !REQUIRED_TOP_LEVEL.includes(k) && !OPTIONAL_TOP_LEVEL.includes(k));
  for (const k of extra) warn(`unknown top-level field (extension, not a failure): ${k}`, 'field baru, belum dikenali validator');
  check('schemaVersion is exactly 2.7', c.schemaVersion === 2.7, `schemaVersion=${c.schemaVersion}`);
  // Kalibrasi per jenis situs (docs/qa/site-kind-calibration.md): siteKind
  // yang dideklarasikan harus salah satu dari dua nilai — nilai lain bukan
  // diam-diam jadi landing, melainkan gagal validasi (deklarasi yang salah
  // tidak boleh lolos sebagai default).
  check('siteKind, if present, is landing|functional', c.siteKind === undefined || c.siteKind === 'landing' || c.siteKind === 'functional', `siteKind=${c.siteKind}`);
  // Fase 14 (QA_MAP §2f): DELETE the scaffold closed enum — the scaffold
  // is declared freely (monument/proof-first/narrative/editorial/...).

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
  // Fase 14 (QA_MAP §2c/§3): DELETE the "at most 2 signal roles" cap — a
  // palette with 3 signal colours is not a defect. KEEP: ≥1 brand and
  // ≥1 background (a palette needs a voice and a field).
  check('colorRoles: >= 1 brand, >= 1 background',
    roleValues.includes('brand') && roleValues.includes('background'),
    `roles=${[...new Set(roleValues)].join(',')}`);
  // Fase 14 (QA_MAP §2c/§3): DELETE signalMaxElements 1–6 — the system cap
  // 6 was calibrated from three sites, not perception.
  // Fase 14 (QA_MAP §3): DELETE additionalProperties:false for colorRoles —
  // extra keys (e.g. signalElements) are a warning, not a fail.
  for (const k of Object.keys(c.colorRoles ?? {})) {
    if (!['roles', 'signalHex', 'signalMaxElements', 'signalPlacements'].includes(k)) warn(`colorRoles: unknown key (extension, not a failure): ${k}`, 'field baru, belum dikenali validator');
  }

  // --- hero ---
  const hero = isObj(c.hero) ? c.hero : {};
  // Fase 14 (QA_MAP §3): DELETE the hero 19-field requirement. What stays
  // required is only what the design actually needs: H1 text, a primary
  // CTA, and a visual / hero description.
  // Fase 14 (v9, V1): h1Lines boleh string (legacy) atau objek { text, tone }
  // (C-04 compiler) — keduanya adalah "H1 text ada".
  const h1LineText = (l) => (typeof l === 'string' ? l : (l?.text ?? ''));
  const hasH1 = Array.isArray(hero.h1Lines) && hero.h1Lines.length >= 1
    && hero.h1Lines.every((l) => typeof h1LineText(l) === 'string' && h1LineText(l).trim().length > 0);
  const hasCTA = isObj(hero.primaryCTA) && typeof hero.primaryCTA.destination === 'string' && hero.primaryCTA.destination.length > 0;
  const hasVisual = hasMin(hero.visualSubject, 1) || hasMin(hero.visualAssetPath, 1);
  check('hero: H1 text, primary CTA, and visual/description are present (§3: only these stay required)',
    hasH1 && hasCTA && hasVisual,
    !hasH1 ? 'no H1 text (h1Lines)' : !hasCTA ? 'no primaryCTA destination' : 'no visualSubject / visualAssetPath');
  // Fase 14 (QA_MAP §2a): DELETE the hero.framing closed enum — framing is declared freely.
  // Fase 14 (QA_MAP §2a): DELETE "desktop ≠ mobile" — a mobile layout that stacks desktop is legitimate.
  // Fase 14 (QA_MAP §2a): DELETE hero.maxElements — the crowding budget is a Roda Pagi element budget, not a quality gate.
  // Fase 14 (QA_MAP §2b/§2c): DELETE h1Lines ≥2 and the per-line ≤
  // maxWordsPerLine word check — an H1 may be one mood sentence and a
  // line may be longer than 5 words. (H1 presence itself is gated by the
  // minimal hero check above; H1 honesty by copy.kind below, KEPT.)
  // Fase 14 (QA_MAP §2b): DELETE highlightedLine — no H1 line is required to be highlighted.
  // Fase 14 (QA_MAP §2b): DELETE highlightColor token — a highlight may use any means, not a palette token.
  // Fase 14 (QA_MAP §2b): DELETE both actionColor checks — a CTA need not
  // use a dedicated "action" token, and need not differ from highlightColor.
  // CTA contrast is gated by the universal contrast checks (KEPT).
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
  // Fase 14 (QA_MAP §2c): DELETE focalPoint — "exactly 1 loud element and
  // it must be the H1" is an Arunika focus budget (judged from the render).
  // Fase 14 (QA_MAP §2c): DELETE hero.photo.photoType closed enum — any
  // photo type may be declared. KEEP (a) the evidence: what the photo shows.
  // Fase 14 (v9, V2): KEEP ini berlaku untuk foto yang dideklarasikan —
  // hero tanpa foto (mis. framing demo-led) tidak punya evidence untuk dicek.
  check('hero.photo.evidence describes what the photo shows (>= 10 chars)',
    !hero.photo || hasMin(hero.photo?.evidence, 10), `evidence=${(hero.photo?.evidence ?? '').length} chars`);
  // Fase 14 (QA_MAP §2a): hero.evidence 10–140 chars DEMOTED to a warning.
  if (!(typeof hero.evidence === 'string' && hero.evidence.length >= 10 && hero.evidence.length <= 140)) warn('hero.evidence is 10..140 chars', `${(hero.evidence ?? '').length} chars`);
  // Fase 14 (QA_MAP §2f): DELETE the handoff.kind closed enum — the handoff is declared freely.
  if (isObj(hero.primaryCTA)) {
    const dest = hero.primaryCTA.destination ?? '';
    const sectionIds = new Set((Array.isArray(c.sections) ? c.sections : []).map((s) => sectionId(s)));
    sectionIds.add('utama');
    check('hero.primaryCTA destination anchor exists in the build',
      typeof dest === 'string' && (dest.startsWith('#') ? sectionIds.has(dest.slice(1)) : /^https?:\/\//.test(dest)),
      `destination=${dest}`);
  }

  // --- sections ---
  const sections = Array.isArray(c.sections) ? c.sections : [];
  check('sections has >= 1 entry', sections.length >= 1, `${sections.length} sections`);
  // Fase 14 (QA_MAP §3): DELETE the per-section 9-field requirement +
  // layoutPattern enum (18), minComponents ≥3, maxEmptyFieldRatio 0–0.6,
  // minColumnBalance 0.4–0.9. A section is declared with a name + content
  // (purpose/visualIdea) — kicker/sub/minComponents are not requirements.
  // (Mirrors the surviving v2.2 per-section presence check in the repo
  // validator, QA_MAP §2a.)
  sections.forEach((s, i) => {
    check(`sections[${i}] "${s?.name ?? '?'}": has a name and content (purpose/visualIdea)`,
      isObj(s) && hasMin(s?.name, 1) && (hasMin(s?.purpose, 3) || hasMin(s?.visualIdea, 5)),
      isObj(s) ? `name="${s?.name ?? '?'}"` : 'not an object');
  });
  // Fase 14 (QA_MAP §2b): DELETE the adjacent-different-layoutPattern rule —
  // two adjacent sections may share a layout.
  const ideas = sections.map((s) => s?.visualIdea);
  // Fase 14 (QA_MAP §2a): visualIdea distinct DEMOTED to a warning — deliberate repetition as rhythm is legitimate.
  if (new Set(ideas).size !== ideas.length) warn('sections: visualIdea is distinct per section', 'two sections share a visual idea');

  // --- proof / rhythm ---
  const proof = isObj(c.proof) ? c.proof : {};
  // Fase 14 (QA_MAP §2b): DELETE proof.galleryMin ≥4, proof.faqMin ≥4, and
  // proof.processSection — the 4/4 proof package and process-as-closer are
  // Senja/Arunika shapes, not trust itself. (namedPeople format + the
  // labelled-omission exception below are KEPT.)
  if (Array.isArray(proof.namedPeople) && proof.namedPeople.length > 0) {
    check('proof.namedPeople entries have name + specialty >= 3 chars',
      proof.namedPeople.every((p) => hasMin(p?.name, 1) && hasMin(p?.specialty, 3)), '');
  } else {
    check('proof.namedPeople empty only with the v2.7 forbidden-by-brief exception',
      proof.namedPeopleForbiddenByBrief === true && hasMin(proof.namedPeopleOmissionReason, 20),
      'namedPeople is empty: needs namedPeopleForbiddenByBrief=true + omission reason >= 20 chars');
  }
  // Fase 24 (D5): DELETE the jolt check (samakan dengan repo validator
  // Fase 14 QA_MAP §2b) — the whole v2.3 rhythm block (rhythm.jolt object
  // + kind marquee/dark-slab/gallery + section + the middle-third rule)
  // is gone. A mid-page jolt is one drama strategy, not a requirement;
  // a page without a jolt is legitimate, and a declared jolt of any kind
  // is a free declaration. The compiler validator used to be the only
  // one still enforcing the closed kind enum + middle-third rule — the
  // two validators contradicted each other; Fase 14 wins.

  // --- type / text / spacing ---
  const type = isObj(c.type) ? c.type : {};
  // Fase 14 (QA_MAP §2a): type families 1–2 DEMOTED to a warning — a 3-family design may be harmonious.
  if (!(Array.isArray(type.families) && type.families.length >= 1 && type.families.length <= 2)) warn('type.families has 1..2 entries', `${Array.isArray(type.families) ? type.families.length : 0} families declared`);
  check('type.scale.basePx > 0 and ratio > 1', type.scale?.basePx > 0 && type.scale?.ratio > 1, '');
  check('type.bodyMinPx >= 15 and labelMinPx >= 11', type.bodyMinPx >= 15 && type.labelMinPx >= 11, '');
  // Self-host font (M14, kalibrasi 13 Des 2026): type.fonts yang
  // dideklarasikan harus merujuk keluarga di type.families, file woff2
  // lokal (bukan URL), dan file-nya harus ada di samping kontrak bila
  // contractDir diberikan — font yang dideklarasikan tapi tidak ada
  // file-nya adalah M14 yang menunggu terjadi.
  if (Array.isArray(type.fonts)) {
    type.fonts.forEach((f, i) => {
      check(`type.fonts[${i}] family is declared in type.families`,
        typeof f?.family === 'string' && (type.families ?? []).includes(f.family), `family=${f?.family}`);
      check(`type.fonts[${i}] file is a local .woff2 path, not a URL`,
        typeof f?.file === 'string' && /\.woff2$/i.test(f.file) && !/^https?:\/\//.test(f.file) && !f.file.startsWith('//'), `file=${f?.file}`);
      if (opts.contractDir && typeof f?.file === 'string' && !/^https?:\/\//.test(f.file)) {
        check(`type.fonts[${i}] file exists (${f.file})`, existsSync(join(opts.contractDir, f.file)), '');
      }
      check(`type.fonts[${i}] weightRange is [min, max] within 100..900`,
        Array.isArray(f?.weightRange) && f.weightRange.length === 2
        && f.weightRange.every((w) => typeof w === 'number' && w >= 100 && w <= 900)
        && f.weightRange[0] <= f.weightRange[1], `weightRange=${JSON.stringify(f?.weightRange)}`);
    });
  }
  // Fase 14 (QA_MAP §2b): DELETE displayWeight ≥800 — elegant 700 display type is legitimate.
  // Fase 14 (QA_MAP §2b): DELETE the label gear (uppercase + tracking
  // ≥0.12em) — Arunika typography, not universal hierarchy.
  // Fase 14 (QA_MAP §2a): DELETE text.maxWordsPerSection — a word cap per section is not a readability measure.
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
  // Fase 14 (QA_MAP §2f): motion.mode enum OPENED — any mode may be declared
  // (none/selective/rich/...). What is gated is consistency between the
  // declared mode and the techniques used, not the value itself.
  check('motion.mode is declared (any mode)', typeof motion.mode === 'string' && motion.mode.length > 0, `mode=${motion.mode}`);
  // Fase 14 (QA_MAP §2f): motion.rationale ≥20 DEMOTED to a warning.
  if (!hasMin(motion.rationale, 20)) warn('motion.rationale explains the choice (>= 20 chars)', 'no rationale recorded for the motion choice');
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
  // Fase 14 (QA_MAP §2d/§2e): DELETE the motion.budget range caps
  // (pin 0–2, WebGL 0–1, horizontal 0–1, interactions/section 0–1,
  // signature 0–1) — spectacle caps, not quality gates. The signature
  // budget CONSISTENCY check below stays (KEEP): when a signature is used,
  // its budget must match.
  // Fase 14 (QA_MAP §2e): motion.rejected DEMOTED to a warning — recording rejections is good process, not a requirement.
  if (!(Array.isArray(motion.rejected) && motion.rejected.length >= 1)) warn('motion.rejected has >= 1 entry', 'no rejected effects recorded');
  const vocab = Array.isArray(motion.vocabulary) ? motion.vocabulary : [];
  // Fase 14 (QA_MAP §2e): DELETE the vocabulary enum — any effect name is legitimate; no effect list is a gate.
  // Fase 14 (QA_MAP §2e): DELETE the per-interaction effect-in-vocabulary
  // check with the vocabulary it depended on.
  // Fase 14 (QA_MAP §2f): DELETE the mode-none purity check — mode none
  // means "no motion is claimed", verified from the render, not from a
  // prohibition list. The selective consistency checks below are KEPT.
  if (motion.mode === 'selective') {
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
  // Fase 14 (QA_MAP §2c/§3): DELETE patterns ≥3 + kebab-case + source —
  // mining named patterns is a method, not a quality gate.
  // Fase 14 (QA_MAP §2c/§3): DELETE the per-pattern exists-in-library
  // check — a pattern need not already exist in data/patterns/.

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
    if ((c.external?.dependencies ?? []).some((d) => d?.kind === 'font' || d?.kind === 'font-file')) need('google-fonts', 'external font dependency');
    for (const [slug, via] of [...needed.entries()].sort()) {
      const rec = registry.get(slug);
      check(`required resource "${slug}" (via ${via}) exists in data/resources/`, rec !== undefined, registry.size === 0 ? 'resources dir missing or empty' : '');
      check(`required resource "${slug}" (via ${via}) is license-verified (status verified)`, rec?.status === 'verified', rec === undefined ? 'no such record' : `status=${rec.status}`);
    }
  }

  // --- decisions / predictions / approval / misc prose ---
  // Fase 14 (QA_MAP §2a/§3): MajorDecisions count 3–5 DEMOTED to a warning;
  // the per-decision format stays a hard gate.
  check('majorDecisions entries have all fields',
    Array.isArray(c.majorDecisions)
    && c.majorDecisions.every((d) => hasMin(d?.decision, 5) && hasMin(d?.rejectedAlternative, 5)
      && ['timeless', 'trend', 'original', 'novel'].includes(d?.reasonClass) && hasMin(d?.reason, 5) && hasMin(d?.cost, 5) && hasMin(d?.mitigation, 5)), '');
  if (Array.isArray(c.majorDecisions) && (c.majorDecisions.length < 3 || c.majorDecisions.length > 5)) {
    warn('majorDecisions has 3..5 entries', `${c.majorDecisions.length} major decision(s) recorded — fewer than 3 recorded decisions is noted, not failed`);
  }
  // Fase 14 (QA_MAP §2a/§3): Predictions count 2–3 DEMOTED to a warning;
  // the per-prediction format (dimension + VERIFIED-status passSignal) stays.
  check('precommitmentPredictions entries have a VERIFIED-status passSignal',
    Array.isArray(c.precommitmentPredictions)
    && c.precommitmentPredictions.every((p) => ['perception', 'comprehension', 'responsive'].includes(p?.dimension)
      && hasMin(p?.claim, 5) && hasMin(p?.viewport, 5) && hasMin(p?.passSignal, 5) && /VERIFIED/i.test(p.passSignal)), '');
  if (Array.isArray(c.precommitmentPredictions) && (c.precommitmentPredictions.length < 2 || c.precommitmentPredictions.length > 3)) {
    warn('precommitmentPredictions has 2..3 entries', `${c.precommitmentPredictions.length} pre-render prediction(s) recorded`);
  }
  check('operatorApproval has by/date/version',
    hasMin(c.operatorApproval?.by, 1) && /^\d{4}-\d{2}-\d{2}$/.test(c.operatorApproval?.date ?? '') && hasMin(c.operatorApproval?.version, 1), '');
  // Fase 14 (QA_MAP §2a): prose minimum lengths (≥10 / non-empty) DEMOTED
  // to warnings — "arah terlalu pendek untuk dinilai", not a fail.
  for (const k of ['thesis', 'loadBearingIdea', 'aestheticRisk']) {
    if (!hasMin(c[k], 10)) warn(`${k} is >= 10 chars`, 'arah terlalu pendek untuk dinilai');
  }
  for (const k of ['brief', 'feeling', 'visitorJob', 'primaryAction', 'mustNotDo', 'hardestConstraint', 'signatureElement']) {
    if (!hasMin(c[k], k === 'brief' ? 1 : 3)) warn(`${k} is non-empty`, 'arah terlalu pendek untuk dinilai');
  }
  // Fase 14 (QA_MAP §3): BanList as process DEMOTED to a warning when empty.
  if (!(Array.isArray(c.banList) && c.banList.length >= 1)) warn('banList has >= 1 entry', 'no ban list recorded');
  // Fase 14 (QA_MAP §3): AntiDefault as process DEMOTED to a warning when
  // missing/short — the generic-default + what-changed record is process.
  if (!(hasMin(c.antiDefault?.genericDefault, 10) && hasMin(c.antiDefault?.whatChanged, 10))) warn('antiDefault has genericDefault + whatChanged (>= 10 chars)', 'anti-default intent too short to judge');
  check('stance has sourceTruth >= 10 chars + evidence class + for/against',
    hasMin(c.stance?.sourceTruth, 10) && ['USER-PROVIDED', 'VERIFIED', 'INFERRED'].includes(c.stance?.sourceTruthEvidence)
    && hasMin(c.stance?.for, 5) && hasMin(c.stance?.against, 5), '');

  return { ok: failures.length === 0, passes, failures, warnings, total: passes.length + failures.length };
}
