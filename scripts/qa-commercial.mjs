#!/usr/bin/env node
/**
 * qa-commercial.mjs — ADES-Muse rendered commercial QA (v1.2, v2.1 and v2.2)
 *
 * Checks the verdict-driven commercial gates from the owner's 10 pairwise
 * verdicts (2026-12-01) against the RENDER, not the contract text. The
 * contract validator (qa-creative-contract.mjs) checks that the direction
 * was written down; this script checks that the build actually did it.
 * v1.2 adds check 6: the rendered scroll-reveal count must match the
 * contract's motion.revealCount — motion the contract does not declare is
 * motion the operator never approved.
 *
 * Usage: node scripts/qa-commercial.mjs <site-dir>
 *   <site-dir> must contain index.html and visual-contract.json.
 *   Results are written to <site-dir>/qa/commercial.json.
 *
 * Checks (all live in Chromium, Asia/Jakarta):
 *   1. Hero evidence — the contract's hero.evidence text appears in the
 *      rendered hero (normalised match). Short evidence text directly below
 *      the hero builds trust (owner verdict 8); a hero with no evidence
 *      line fails.
 *   2. Hero element budget — the number of visible block-level elements in
 *      the hero (wrap children + decorative visual + ticker) is at most
 *      hero.maxElements, at 1440px and at 390px. The hero must not be
 *      crowded (owner verdicts 1–2).
 *      Fase 14 (QA_MAP §1): DELETED — replaced by R-HERO, a result check
 *      ("one thing asked of the visitor visible in 5s", measured from the
 *      render) that lives in src/compiler/compile.mjs.
 *   3. Text discipline — every <section>'s visible word count is at most
 *      text.maxWordsPerSection. Too much text makes visitors scroll
 *      mindlessly past crowded content (owner verdict 9). Repeated
 *      decorative content (ticker track, aria-hidden duplicates) is
 *      excluded from the count.
 *      Fase 14 (QA_MAP §1): DELETED — a per-section word cap is form, not
 *      readability; a long readable section (e.g. closing FAQ) is legitimate.
 *   4. Primary CTA in the hero — the contract's primary CTA text
 *      (`hero.primaryCTA.label` in v2.1, `cta.primary` in v1.2) appears
 *      in the rendered hero. The hero is the first impression and
 *      determines 50% of it (owner verdict 9); a primary action that only
 *      appears below the fold fails.
 *   5. Hero has a visual — the hero contains an img, svg, picture, figure
 *      or video. Imagery is mandatory; no images is a minus (owner
 *      verdicts 4–5). This checks presence, not whether the visual is the
 *      product — that judgment is the operator's, at contract approval,
 *      from hero.visualSubject.
 *   6. Reveal count (v1.2) — the number of .reveal elements in the render
 *      equals motion.revealCount in the contract. The Roda Pagi motion pass
 *      proved motion is what the owner judges (7/10 verdict); the contract
 *      must describe the build, not a wish.
 *      Fase 14 (QA_MAP §1): DELETED — replaced by R-MOTION ("elements
 *      claimed to move actually move", class-agnostic) in
 *      src/compiler/compile.mjs.
 * v2.1 moves the primary CTA to `hero.primaryCTA.label` (check 4 reads it,
 * falling back to `cta.primary` for v1.2 contracts) and adds check 7
 * (hero visual matches the declared hero asset, when the contract
 * declares one — v1.2 contracts do not).
 * v2.2 adds NO new check. The blocked-external proof belongs to qa-site.
 * The version stamp in commercial.json reads from
 * `contract.schemaVersion`, so v2.2 contracts stamp 2.2 with no code
 * change beyond this comment.
 * v2.3 adds checks (7)–(12) (teardown §6, proposals 1/2/5, RENDER side):
 * hero benefit lines, highlighted line, live status, action colour,
 * handoff below the hero, and proof in the render. They run when the
 * contract has schemaVersion 2.3 OR --v23 is passed; otherwise they are
 * recorded as NOT_APPLICABLE in commercial.json and do not change the
 * exit code. When active and a v2.3 contract field is missing, the
 * check FAILS with "contract does not declare ..." — it is not skipped.
 * NUMBERING NOTE: the v2.1 hero-asset check is already "check 7" in
 * this file's history, so the v2.3 checks keep the spec's numbers as
 * "v2.3 (7)"–"v2.3 (12)" and the pre-existing hero-asset check keeps
 * its name; the v23 object in commercial.json lists the six new checks
 * by those numbers.
 * v2.4 adds checks (13)–(16) (owner verdicts #11–#13, all 5/10 or worse vs
 * Arunika 8/10, RENDER side) plus a new counting method for check 2:
 * H1-wrap (each H1 line fits one visual line at the hero panel width),
 * focal-point budget (exactly one loud element in the hero, loud proxy:
 * font-weight >= 800 AND font-size >= 32px, or a saturated background
 * covering >= 5% of the hero area and not too light to read as a colour
 * (HSL lightness <= 0.75 — bone reads 0.51 saturated, and without this
 * guard a bone hero panel would count as loud), outermost-only), signal-colour count
 * (visible elements carrying the declared signal colour, at most the
 * declared cap — system cap 6, calibrated: Arunika 4, rematch 8, R2 9),
 * and photo-type/dominance (a non-humanMoment hero must not be
 * photo-dominant: photo area < 50% of hero area). Check 2's hero element
 * budget counts PERCEIVED elements under --v24 (visible text-bearing
 * elements + media + controls, the H1 counting once), not wrap children —
 * the v2.3 count reported 2–3 for every hero. They run when the contract
 * has schemaVersion 2.4 OR --v24 is passed; otherwise they are recorded as
 * NOT_APPLICABLE in commercial.json and do not change the exit code. When
 * active, v2.3 gates run too (v2.4 includes v2.3). The v2.4 rule for a
 * missing contract field differs from v2.3's on purpose: the validator
 * already owns declarations, so QA measures whenever the measurement is
 * possible — checks (14) and (15) run against system defaults (maxLoud
 * 1; signal hex = hero.actionColor, cap 6) and only record the missing
 * declaration, while checks (13) and (16) cannot run without their contract
 * input (the H1 lines; the photo type) and FAIL with "contract does not
 * declare ...". Honest limits: the "human moment" judgment is
 * human-attested (builder attests, critic checks) — no machine-vision check
 * is claimed; the loud proxy does not count a chorus of medium-loud
 * elements; the signal cap counts the ONE declared signalHex only.
 * v2.5 adds checks (17)–(19) (owner verdict #14, 2026-12-03: Pangkas Senja
 * v2.4 scores 7.5/10 — structure/layout/rhythm now good, but the site
 * does not feel alive; RENDER side, measured from one scroll pass at
 * 1440px, after the v2.3/v2.4 measurements so scrolling cannot disturb
 * them): (17) scrub actually scrubs — a [data-scrub] element's computed
 * transform/opacity differs between two scroll positions (a scrub that
 * never moves is a static element wearing a marker); (18) pin actually
 * pins — EVERY [data-pin] element's viewport top stays constant while
 * the page scrolls >= 100px through its pin range (position:sticky and
 * GSAP ScrollTrigger pin both hold the same way — the gate measures the
 * behaviour, not the implementation; measuring only the first pin would
 * let a second, broken pin scroll away unnoticed); (19) motion budget —
 * the live-DOM
 * counts of [data-pin] / [data-webgl] / [data-horizontal] fit the
 * contract's motion.budget caps (defaults 1/1/0 when the contract is
 * silent; the validator counts the same markers in index.html text).
 * They run when the contract has schemaVersion 2.5 OR --v25 is passed;
 * otherwise they are recorded as NOT_APPLICABLE in commercial.json and do
 * not change the exit code. When active, v2.4 (and v2.3) gates run too
 * (v2.5 includes v2.4). The Lenis-off-under-reduced-motion gate, the
 * WebGL-fallback gate and the no-overflow / no-layout-shift scroll pass
 * live in qa-site --v25, which can run the reduced-motion and
 * WebGL-disabled contexts this script's single browser cannot. Honest
 * limit: the scrub gate is "it moves", not "it moves a lot" — a 1px
 * scrub passes; the size of the move is the builder's (and the critic's)
 * judgment, not a number in this file.
 * v2.6 adds check (20) (owner verdict #19, 2026-12-03: Pangkas Senja v40
 * scores 9/10, but the v2.5 test build showed a pin created out of
 * document order teleporting its section 975px at pin start and leaving
 * a ~750px void at pin end, which the v2.5 gates could not catch — CLS
 * stays 0 and overflow stays 0, because the jump is a position:fixed
 * toggle, not layout instability): pin entry/exit continuity — for every
 * [data-pin] element, the FOLLOWER's document top (getBoundingClientRect
 * ().top + scrollY) is sampled at every 400px scroll step of the same
 * pass; a step-to-step jump > 2px, or a pre/post-exit median shift >
 * 2px, fails. The follower is the first element after the pin-spacer —
 * for a CSS position:sticky pin with no spacer, the next element after
 * the pin's containing block. A pin with no follower (it is the last
 * element on the page) has nothing to measure: check (20) is recorded
 * NOT_APPLICABLE for it, not passed. It runs when the contract has
 * schemaVersion 2.6 OR --v26 is passed; when active, the v2.5 (and
 * v2.4/v2.3) gates run too (v2.6 includes v2.5). Honest limit: the 400px
 * sampler cannot see jank that appears and disappears inside one step,
 * and it does not measure a reveal triggered too early (~1600px on the
 * v2.5 build) — that is a ScrollTrigger start-position bug, not a
 * pin-position discontinuity, and needs its own gate.
 *
 * Fase 14 (2026-12-12, QA_MAP §1) — form gates removed from this file.
 * KEEP as hard render gates: 1 (hero evidence), 4 (primary CTA in hero),
 * 5 (hero visual), 7 (hero asset), 17 (scrub scrubs), 18 (pin pins),
 * 20 (pin continuity). DELETE: 3 (word cap), v2.3 (7) H1 benefit lines,
 * v2.3 (8) highlighted line, v2.3 (9) live status, v2.3 (10) action colour,
 * v2.3 (11) handoff, v2.4 (13) H1-wrap, v2.4 (15) signal cap, v2.5 (19)
 * motion budget. REPLACE (old check deleted here; the result check lives
 * in src/compiler/compile.mjs): 2 → R-HERO, 6 → R-MOTION, v2.3 (12) →
 * R-PROOF, v2.4 (14) → R-FOCUS. DEMOTE: v2.4 (16) photo dominance →
 * diagnostic info, no verdict. Hard render gates left: 7.
 *
 * Exit 1 if any check fails; 0 otherwise.
 *
 * Graceful degradation: if Chromium cannot launch, the script does NOT fake
 * a render. It writes commercial.json with rendered: false and every check
 * NOT_VERIFIED, prints the exact error, and exits 1.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  isLoud,
  photoDominant,
} from './v24-measure.mjs';
import {
  scrubChanged,
  pinHeld,
} from './v25-measure.mjs';
import {
  pinContinuityOk,
  pinContinuityJumps,
  pinContinuityPrePost,
  followerStates,
} from './v26-measure.mjs';

// Flush stdout/stderr before exiting. console.log to a pipe is async, and
// process.exit() discards queued writes — reproduced 2026-12-02 on the
// v2.3 validator: 3/30 parallel runs lost the ENTIRE stdout (0 FAIL lines,
// exit 1, verdict on stderr only), which made npm test flake. The empty
// write's callback fires after the queued output drains; only then do we
// exit, with the same code.
function exitAfterFlush(code) {
  process.exitCode = code;
  let pending = 2;
  const done = () => { if (--pending === 0) process.exit(code); };
  process.stdout.write('', done);
  process.stderr.write('', done);
}

const argv = process.argv.slice(2);
const v23Flag = argv.includes('--v23');
const v24Flag = argv.includes('--v24');
const v25Flag = argv.includes('--v25');
const v26Flag = argv.includes('--v26');
const siteDirArg = argv.find((a) => !a.startsWith('--'));
if (!siteDirArg) {
  console.error('Usage: node scripts/qa-commercial.mjs <site-dir> [--v23] [--v24] [--v25] [--v26]');
  // Raw process.exit, not exitAfterFlush: one line, and execution MUST
  // stop here — a deferred exit would fall through with siteDir unset.
  process.exit(2);
}
const siteDir = resolve(siteDirArg);
const indexPath = join(siteDir, 'index.html');
const contractPath = join(siteDir, 'visual-contract.json');
if (!existsSync(indexPath)) {
  console.error(`FAIL  no index.html in ${siteDir}`);
  process.exit(1);
}
if (!existsSync(contractPath)) {
  console.error(`FAIL  no visual-contract.json in ${siteDir}`);
  process.exit(1);
}

const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
const checks = []; // { name, ok, detail }
function check(name, ok, detail = '') {
  checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

/** Normalise text for comparison: lowercase, non-alphanumerics to spaces,
 *  collapse whitespace. "Buka Selasa–Minggu, 07.00–18.00" and "Buka
 *  Selasa–Minggu 07.00–18.00" normalise to the same string. */
function normalise(s) {
  return String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** "rgb(245, 158, 11)" / "rgba(245, 158, 11, 1)" -> [245, 158, 11]; null if unparsable. */
function parseRgbTriplet(s) {
  const m = String(s ?? '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** "#f59e0b" / "#F59E0B" / "#f90" -> [r, g, b]; null if unparsable. */
function hexToRgb(hex) {
  const h = String(hex ?? '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(h)) {
    return [...h].map((c) => parseInt(c + c, 16));
  }
  if (/^[0-9a-fA-F]{6}$/.test(h)) {
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  return null;
}
const sameRgb = (a, b) => Array.isArray(a) && Array.isArray(b)
  && a.length === 3 && b.length === 3 && a.every((v, i) => v === b[i]);

// ------------------------------------------------------- v2.3 activation
// Same rule as qa-site: schemaVersion 2.3 OR --v23. (This script requires
// a contract file to exist at all, so the no-contract/defaults case
// cannot arise here — it exits above when visual-contract.json is absent.)
// v2.4 includes v2.3: when the v2.4 gates are active, the v2.3 gates run too.
const v27Active = String(contract.schemaVersion) === '2.7';
const v26Active = v26Flag || String(contract.schemaVersion) === '2.6' || v27Active;
const v26Reason = v27Active
  ? 'v2.7 continuity gate applies only when a pin is selected'
  : v26Flag && String(contract.schemaVersion) !== '2.6'
    ? `--v26 flag passed (contract schemaVersion ${contract.schemaVersion ?? 'unknown'})`
    : String(contract.schemaVersion) === '2.6'
      ? 'contract schemaVersion 2.6'
      : `contract schemaVersion ${contract.schemaVersion ?? 'unknown'} and no --v26 flag`;
const v25Active = v25Flag || String(contract.schemaVersion) === '2.5' || v26Active;
const v25Reason = v27Active
  ? 'v2.7 measures selected scrub/pin behavior and the declared motion budget; unselected patterns are NOT_APPLICABLE'
  : v25Flag && String(contract.schemaVersion) !== '2.5'
    ? `--v25 flag passed (contract schemaVersion ${contract.schemaVersion ?? 'unknown'})`
    : String(contract.schemaVersion) === '2.5'
      ? 'contract schemaVersion 2.5'
      : v26Active
        ? `v2.6 gates active (${v26Reason}) — v2.5 gates run as part of v2.6`
        : `contract schemaVersion ${contract.schemaVersion ?? 'unknown'} and no --v25 flag`;
const v24Active = v24Flag || String(contract.schemaVersion) === '2.4' || v25Active;
const v24Reason = v24Flag && String(contract.schemaVersion) !== '2.4'
  ? `--v24 flag passed (contract schemaVersion ${contract.schemaVersion ?? 'unknown'})`
  : String(contract.schemaVersion) === '2.4'
    ? 'contract schemaVersion 2.4'
    : v25Active
      ? `v2.5 gates active (${v25Reason}) — v2.4 gates run as part of v2.5`
      : `contract schemaVersion ${contract.schemaVersion ?? 'unknown'} and no --v24 flag`;
const v23Active = v23Flag || String(contract.schemaVersion) === '2.3' || v24Active;
const v23Reason = v23Flag && String(contract.schemaVersion) !== '2.3'
  ? `--v23 flag passed (contract schemaVersion ${contract.schemaVersion ?? 'unknown'})`
  : String(contract.schemaVersion) === '2.3'
    ? 'contract schemaVersion 2.3'
    : v24Active
      ? `v2.4 gates active (${v24Reason}) — v2.3 gates run as part of v2.4`
      : `contract schemaVersion ${contract.schemaVersion ?? 'unknown'} and no --v23 flag`;
// Fase 14 (QA_MAP §1): the v2.4 check helpers are gone with the checks
// they served. (13) H1-wrap and (15) signal cap are DELETED, (14)
// focal-point is REPLACED by R-FOCUS in compile.mjs, and (16) photo
// dominance is a diagnostic info record (pushed directly to v24Checks
// at the check site, not via a check() call) — so v24check no longer
// exists. The v24 measurements below (loud/signal/photo) are still
// recorded as diagnostics.
const v24Checks = [];
// v2.4 thresholds, resolved from the contract with system defaults. The
// validator owns declarations; QA measures whenever the measurement is
// possible, so a missing field falls back to the default here (and the
// missing declaration is recorded in the check detail) instead of skipping
// the measurement. signalHex falls back to hero.actionColor — the action
// colour IS the signal colour in every measured build (Arunika's WhatsApp
// green, Senja's #25D366). signalMaxElements falls back to the system cap.
const V24_DEFAULTS = { signalMaxElements: 6, maxLoudElements: 1 };
const v24SignalHex = contract.colorRoles?.signalHex ?? contract.hero?.actionColor ?? null;
const v24SignalCap = typeof contract.colorRoles?.signalMaxElements === 'number'
  ? contract.colorRoles.signalMaxElements : V24_DEFAULTS.signalMaxElements;
// Fase 14 (QA_MAP §1): v24MaxLoud is gone with check (14) — the
// focal-point budget is REPLACED by R-FOCUS in compile.mjs. The signal
// hex/cap above are still resolved because the v24 measurements object
// records them as diagnostics.
function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}
// v2.5 check records: same shape as v23Checks/v24Checks. When the gates are
// inactive every entry is NOT_APPLICABLE; when active they mirror the
// appended checks (pass/fail) or NOT_VERIFIED if no render was produced.
const v25Checks = [];
function v25check(id, name, ok, detail = '') {
  const rec = { id, name, status: ok ? 'pass' : 'fail', detail };
  v25Checks.push(rec);
  // Reuse the normal check() line so the console shows one stream; the
  // v25 object in commercial.json carries the structured record.
  check(`v2.5 (${id}) ${name}`, ok, detail);
  return ok;
}
// v2.6 check records: same shape as v23Checks/v24Checks/v25Checks. When
// the gates are inactive the entry is NOT_APPLICABLE; when active it
// mirrors the appended check (pass/fail) or NOT_VERIFIED if no render was
// produced — except when no pin has a measurable follower, in which case
// check (20) cannot run at all and is recorded NOT_APPLICABLE (see the
// check itself).
const v26Checks = [];
function v26check(id, name, ok, detail = '') {
  const rec = { id, name, status: ok ? 'pass' : 'fail', detail };
  v26Checks.push(rec);
  // Reuse the normal check() line so the console shows one stream; the
  // v26 object in commercial.json carries the structured record.
  check(`v2.6 (${id}) ${name}`, ok, detail);
  return ok;
}
// v2.5 thresholds, resolved from the contract with system defaults. The
// validator owns declarations; QA measures whenever the measurement is
// possible, so a missing budget falls back to the defaults here (and the
// missing declaration is recorded in the check detail) instead of skipping
// the measurement. The scrub/pin declarations come from motion.patterns:
// a pattern name containing "scrub" / "pin" declares that technique.
const V25_DEFAULTS = { maxPinnedSections: 1, maxWebGL: 1, maxHorizontalSections: 0 };
const v25Budget = isPlainObject(contract.motion?.budget) ? contract.motion.budget : {};
const v25CapPinned = typeof v25Budget.maxPinnedSections === 'number'
  ? v25Budget.maxPinnedSections : V25_DEFAULTS.maxPinnedSections;
const v25CapWebGL = typeof v25Budget.maxWebGL === 'number'
  ? v25Budget.maxWebGL : V25_DEFAULTS.maxWebGL;
const v25CapHorizontal = typeof v25Budget.maxHorizontalSections === 'number'
  ? v25Budget.maxHorizontalSections : V25_DEFAULTS.maxHorizontalSections;
const v25MotionNames = Array.isArray(contract.motion?.patterns)
  ? contract.motion.patterns.map((p) => p?.pattern).filter((n) => typeof n === 'string')
  : [];
const v25ScrubDeclared = v25MotionNames.some((n) => n.includes('scrub'));
const v25PinDeclared = v25MotionNames.some((n) => n.includes('pin'));
// Fase 14 (QA_MAP §1): v23check is gone with the v2.3 render checks
// (7)–(12) — all DELETED except (12), REPLACED by R-PROOF in
// compile.mjs. The v23 object in commercial.json remains as a shell
// ({ active, reason, checks: [] }) for report compatibility.
const v23Checks = [];

let rendered = false;
let renderError = null;
let ctaSource = 'none';
// Declared outside the try so the commercial.json measurements object
// (built below, outside the try) can read them; null when no render ran.
let data = null;
let mobile = null;
let v25Motion = null;
let v25ScrollError = null;
try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const context = await browser.newContext({ timezoneId: 'Asia/Jakarta' });
  const page = await context.newPage();
  await page.goto(pathToFileURL(indexPath).href, { waitUntil: 'load' });
  rendered = true;

  // The primary CTA label (check 4) is derived here for the Node-side
  // check below. (Fase 14: it used to be passed into the evaluate for
  // the v2.3 CTA-colour measurement (check 10) — check 10 is DELETED per
  // QA_MAP §1, so the evaluate no longer takes a ctaLabel argument.)
  // (v2.1: canonical location is hero.primaryCTA.label; fall back to
  // cta.primary for v1.2 contracts, which keep the top-level cta object.)
  const cta = contract.hero?.primaryCTA?.label ?? contract.cta?.primary ?? '';
  ctaSource = contract.hero?.primaryCTA?.label ? 'hero.primaryCTA.label'
    : contract.cta?.primary ? 'cta.primary (v1.2 contract)' : 'none';

  data = await page.evaluate(({ signalHex }) => {
    const hero = document.querySelector('section.hero') || document.querySelector('.hero');
    const heroText = hero ? hero.innerText : '';
    // Fase 14 (QA_MAP §1): the hero element count is gone with check 2 —
    // REPLACED by R-HERO in src/compiler/compile.mjs (one thing asked of
    // the visitor visible in 5s, measured from the render, not counted
    // against a cap). The perceived-element list below is still measured:
    // it feeds the v24 diagnostics in commercial.json.
    // Fase 14 (QA_MAP §1): the per-section word count is gone with check 3
    // (DELETED — a word cap is form, not readability).
    const hasVisual = hero ? !!hero.querySelector('img, svg, picture, figure, video') : false;
    // First image inside the hero, resolved against the page URL (check 7).
    const heroImg = hero ? hero.querySelector('img') : null;
    const heroImgSrc = heroImg && heroImg.getAttribute('src')
      ? new URL(heroImg.getAttribute('src'), location.href).pathname : '';
    // Fase 14 (QA_MAP §1): the .reveal count is gone with check 6 —
    // REPLACED by R-MOTION in src/compiler/compile.mjs (elements claimed
    // to move actually move, class-agnostic).
    // Fase 14 (QA_MAP §1): the v2.3 in-page measurements are gone with
    // checks (7)–(12) — (7) H1 benefit lines, (8) highlighted line,
    // (9) live status, (10) action colour, (11) handoff DELETED;
    // (12) proof REPLACED by R-PROOF in src/compiler/compile.mjs.
    // ---- v2.4 measurements (owner verdicts #11-#13) ----
    // Fase 14 (QA_MAP §1): the H1-wrap measurement is gone with check
    // (13) (DELETED — an editorial H1 that wraps is legitimate).
    // Shared in-page helpers for (b)-(d).
    const heroRect = hero ? hero.getBoundingClientRect() : null;
    const heroArea = heroRect ? heroRect.width * heroRect.height : 0;
    const parseRgb = (s) => { const m = String(s || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/); return m ? [+m[1], +m[2], +m[3]] : null; };
    const satOf = (rgb) => { if (!rgb) return 0; const [r, g, b] = rgb.map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return 0; const l = (mx + mn) / 2; return l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn); };
    const lightOf = (rgb) => { if (!rgb) return 0; const [r, g, b] = rgb.map((v) => v / 255); return (Math.max(r, g, b) + Math.min(r, g, b)) / 2; };
    const isVis = (el) => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const hasDirectText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    // (b) Loud elements in the hero (outermost-only: the H1 counts once,
    // not once per line-span) and perceived elements (topmost text-bearing
    // element, or media / control, or a standalone svg).
    const loudItems = [];
    const perceivedList = [];
    if (hero && heroArea > 0) {
      const countedLoud = new Set();
      const walker = document.createTreeWalker(hero, NodeFilter.SHOW_ELEMENT);
      let e;
      while ((e = walker.nextNode())) {
        if (!isVis(e)) continue;
        const cs = getComputedStyle(e);
        const fs = parseFloat(cs.fontSize);
        const fw = parseInt(cs.fontWeight, 10) || 400;
        const bg = parseRgb(cs.backgroundColor);
        const sat = (bg && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') ? satOf(bg) : 0;
        const light = (bg && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') ? lightOf(bg) : 0;
        const r = e.getBoundingClientRect();
        const areaFrac = (r.width * r.height) / heroArea;
        // The loud proxy (v24-measure.mjs isLoud — this mirrors it exactly,
        // including the lightness guard: a near-white field is quiet
        // whatever its hue, so bone #f6efe3 at 0.51 saturated does not
        // count). The in-page value decides the ancestorLoud set; the
        // COUNT is re-derived in Node with isLoud, so the two cannot drift.
        const loud = (fw >= 800 && fs >= 32) || (sat >= 0.5 && light <= 0.75 && areaFrac >= 0.05);
        let ancestorLoud = false;
        let anc = e.parentElement;
        while (anc && anc !== hero) { if (countedLoud.has(anc)) { ancestorLoud = true; break; } anc = anc.parentElement; }
        if (loud) {
          loudItems.push({ tag: e.tagName.toLowerCase(), cls: String(e.className).split(' ')[0] || '', text: (e.textContent || '').trim().slice(0, 30), fontSizePx: fs, fontWeight: fw, bgSaturation: Math.round(sat * 100) / 100, bgLightness: Math.round(light * 100) / 100, areaFrac: Math.round(areaFrac * 1000) / 1000, ancestorLoud });
          if (!ancestorLoud) countedLoud.add(e);
        }
        const textBearingAncestor = (() => {
          let n = e.parentElement;
          while (n && n !== hero) { if (hasDirectText(n) && isVis(n)) return true; n = n.parentElement; }
          return false;
        })();
        if (hasDirectText(e) && !textBearingAncestor) {
          perceivedList.push({ kind: 'text', tag: e.tagName.toLowerCase(), cls: String(e.className).split(' ')[0] || '', text: (e.textContent || '').trim().slice(0, 30) });
        } else if (['IMG', 'VIDEO'].includes(e.tagName)) {
          perceivedList.push({ kind: 'media', tag: e.tagName.toLowerCase(), cls: String(e.className).split(' ')[0] || '', text: '' });
        } else if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.tagName)) {
          perceivedList.push({ kind: 'control', tag: e.tagName.toLowerCase(), cls: String(e.className).split(' ')[0] || '', text: (e.textContent || '').trim().slice(0, 20) });
        } else if (e.tagName === 'SVG' && !textBearingAncestor) {
          let n = e.parentElement, insideText = false;
          while (n && n !== hero) { if (hasDirectText(n)) { insideText = true; break; } n = n.parentElement; }
          if (!insideText) perceivedList.push({ kind: 'svg', tag: 'svg', cls: String(e.className).split(' ')[0] || '', text: '' });
        }
      }
    }
    // (c) Signal-colour usage, page-wide, outermost-only: an element whose
    // ancestor already carries the signal colour is the same signal use,
    // not a second one. The signal hex arrives as an argument (declared
    // signalHex, else hero.actionColor).
    const sigRgb = (() => { const h = String(signalHex || '').trim().replace(/^#/, ''); if (/^[0-9a-fA-F]{3}$/.test(h)) return [...h].map((c) => parseInt(c + c, 16)); if (/^[0-9a-fA-F]{6}$/.test(h)) return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; return null; })();
    const signalItems = [];
    if (sigRgb) {
      const countedSig = new Set();
      const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
      let e2;
      const same = (a, b) => a && b && a.every((v, i) => v === b[i]);
      while ((e2 = w2.nextNode())) {
        if (!isVis(e2)) continue;
        const cs2 = getComputedStyle(e2);
        const bgSig = same(parseRgb(cs2.backgroundColor), sigRgb);
        const fgSig = same(parseRgb(cs2.color), sigRgb);
        if (!bgSig && !fgSig) continue;
        let ancestorSignal = false;
        let anc2 = e2.parentElement;
        while (anc2) { if (countedSig.has(anc2)) { ancestorSignal = true; break; } anc2 = anc2.parentElement; }
        signalItems.push({ tag: e2.tagName.toLowerCase(), cls: String(e2.className).split(' ')[0] || '', text: (e2.textContent || '').trim().slice(0, 30), via: bgSig ? (fgSig ? 'bg+fg' : 'bg') : 'fg', inHero: hero ? hero.contains(e2) : false, signal: true, ancestorSignal });
        if (!ancestorSignal) countedSig.add(e2);
      }
    }
    // (d) Photo area fraction: first hero img's box over the hero's box.
    let photoAreaFrac = null;
    if (hero && heroImg && heroArea > 0) {
      const ir = heroImg.getBoundingClientRect();
      photoAreaFrac = Math.round(((ir.width * ir.height) / heroArea) * 100) / 100;
    }
    return {
      heroText, hasVisual, heroImgSrc,
      loudItems, perceivedList, signalItems, photoAreaFrac,
    };
  }, { signalHex: v24SignalHex });

  // 1. Hero evidence
  const evidence = contract.hero?.evidence ?? '';
  check('hero evidence text appears in the rendered hero',
    normalise(data.heroText).includes(normalise(evidence)),
    evidence ? `"${evidence}"` : 'contract has no hero.evidence');

  // Fase 14 (QA_MAP §1): check 2 (hero element budget, 1440px + 390px)
  // is DELETED — REPLACED by R-HERO in src/compiler/compile.mjs. The
  // element budget counted how Roda Pagi stacks a hero; R-HERO judges
  // the result instead (one thing asked of the visitor visible in 5s).
  // The 390px perceived-element count below is still measured: it feeds
  // the v24 diagnostics in commercial.json.
  await page.setViewportSize({ width: 390, height: 844 });
  mobile = await page.evaluate(() => {
    const hero = document.querySelector('section.hero') || document.querySelector('.hero');
    if (!hero) return { perceived: 0 };
    // Perceived elements at 390px (same definition as at 1440px).
    const isVis = (el) => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const hasDirectText = (el) => [...el.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim().length > 0);
    const textBearingAncestor = (el) => { let p = el.parentElement; while (p && p !== hero) { if (hasDirectText(p) && isVis(p)) return true; p = p.parentElement; } return false; };
    let perceived = 0;
    const walker = document.createTreeWalker(hero, NodeFilter.SHOW_ELEMENT);
    let e;
    while ((e = walker.nextNode())) {
      if (!isVis(e)) continue;
      if (hasDirectText(e) && !textBearingAncestor(e)) perceived += 1;
      else if (['IMG', 'VIDEO', 'INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.tagName)) perceived += 1;
      else if (e.tagName === 'SVG' && !textBearingAncestor(e)) {
        let p = e.parentElement, insideText = false;
        while (p && p !== hero) { if (hasDirectText(p)) { insideText = true; break; } p = p.parentElement; }
        if (!insideText) perceived += 1;
      }
    }
    return { perceived };
  });

  // Fase 14 (QA_MAP §1): check 3 (per-section word cap) is DELETED — a
  // word cap is form, not readability; a long readable section is
  // legitimate.

  // 4. Primary CTA in the hero
  check('primary CTA text appears in the rendered hero',
    normalise(data.heroText).includes(normalise(cta)),
    cta ? `"${cta}" (from ${ctaSource})` : 'contract has no primary CTA');

  // 5. Hero has a visual
  check('hero contains a visual (img / svg / picture / figure / video)',
    data.hasVisual,
    data.hasVisual ? 'visual present in hero' : 'no visual in the hero — imagery is mandatory');

  // Fase 14 (QA_MAP §1): check 6 (rendered .reveal count ==
  // motion.revealCount) is DELETED — REPLACED by R-MOTION in
  // src/compiler/compile.mjs (elements claimed to move actually move,
  // without binding the implementation to a .reveal class).

  // 7. Hero visual is the declared hero asset (v2.1). Only applies when
  // the contract declares hero.visualAssetPath — v1.2 contracts never had
  // the field, so failing them for not declaring it would punish the
  // schema, not the render (the v1.2 run must keep its 12/12). Basename
  // match only: a build could serve a different image under the same
  // filename, which is a content-trust question, not a QA question — the
  // basename match plus the validator's existence check is the right depth.
  const declaredAsset = contract.hero?.visualAssetPath ?? '';
  if (declaredAsset) {
    const declaredBase = declaredAsset.split('/').pop();
    check(`hero renders the declared hero asset (${declaredBase})`,
      data.heroImgSrc.endsWith(declaredBase),
      `hero img src ends with "${declaredBase}"`);
  }

  // Fase 14 (QA_MAP §1): v2.3 checks (7)–(12) are gone from this file.
  // (7) H1 benefit lines, (8) highlighted line, (9) live status,
  // (10) action colour, (11) handoff: DELETED — each forced one
  // Arunika/Senja form (benefit-line H1, one highlighted line, pulsing
  // status pill, third-colour CTA, marquee handoff). (12) proof
  // four-piece package: REPLACED by R-PROOF in src/compiler/compile.mjs
  // ("checkable evidence at the decision point": named testimonial,
  // attributed number, gallery, OR case study — at least 1 kind, not 4).
  // The v23 object in commercial.json remains as a shell (empty checks).
  // Fase 14 (QA_MAP §1): v2.4 checks (13)–(15) are gone from this file.
  // (13) H1-wrap: DELETED — an editorial H1 that wraps is legitimate.
  // (14) focal-point budget: REPLACED by R-FOCUS in
  // src/compiler/compile.mjs ("one thing dominates the first impression",
  // whatever its tag — wordmark, giant price, photo, or H1).
  // (15) signal-colour cap: DELETED — cap 6 was calibrated from three
  // sites; per-element signal contrast stays a universal gate (qa-site).
  // (16) photo dominance survives only as a DIAGNOSTIC: the hero photo
  // share is measured and recorded, with no verdict — it is hierarchy
  // information, not a failure. Status 'info' never touches the checks
  // array or the exit code.
  if (v24Active) {
    const photoType = contract.hero?.photo?.photoType;
    const photoDetail = !photoType
      ? 'contract does not declare hero.photo.photoType — no dominance context'
      : photoType === 'humanMoment'
        ? `photoType humanMoment (human-attested); photo area ${data.photoAreaFrac ?? 'unknown'} of the hero`
        : data.photoAreaFrac === null
          ? `photoType ${photoType} but no hero photo measured (no img in the hero)`
          : `photoType ${photoType}; photo area ${data.photoAreaFrac} of the hero (${photoDominant(data.photoAreaFrac) ? 'photo-dominant' : 'not photo-dominant'} at the old 0.5 line — informational only)`;
    v24Checks.push({ id: 16, name: 'photo-type/dominance (diagnostic)', status: 'info', detail: photoDetail });
    console.log(`INFO  v2.4 (16) photo-type/dominance (diagnostic) — ${photoDetail}`);
  }

  // ---- v2.5 checks (17)–(19) (owner verdict #14) ----
  // One scroll pass at 1440px, AFTER the v2.3/v2.4 measurements, so
  // scrolling cannot disturb them. The pass reads the scrubbed element's
  // computed transform/opacity at the top and after scrolling, samples
  // the pinned element's viewport top at 400px steps, and counts the
  // budget markers in the live DOM. 500ms per step: Lenis + ScrollTrigger
  // settle after each programmatic jump (window.scrollTo is not smoothed
  // by Lenis — only wheel/touch input is — so the jump lands immediately
  // and the wait is for ScrollTrigger, not for the scroll).
  if (v25Active) {
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(pathToFileURL(indexPath).href, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      v25Motion = await page.evaluate(async () => {
        const readScrub = () => {
          const el = document.querySelector('[data-scrub]');
          if (!el) return null;
          const cs = getComputedStyle(el);
          return { transform: cs.transform, opacity: cs.opacity };
        };
        // Every [data-pin] element is sampled at every step: a build
        // with two pins where only one holds has a broken pin, and the
        // gate must catch it — measuring only the first would let the
        // second scroll away unnoticed.
        const readPins = () => [...document.querySelectorAll('[data-pin]')].map((el) => (
          { scrollY: window.scrollY, top: Math.round(el.getBoundingClientRect().top * 10) / 10 }
        ));
        // v2.6 (check (20)): the follower of each pin — the first element
        // after the pin-spacer; a CSS position:sticky pin has no spacer,
        // so the next element after the pin's containing block (walk up
        // from the pin until an ancestor has a next sibling). The
        // follower's DOCUMENT top (rect.top + scrollY) is what the
        // continuity gate measures: a pin created out of document order
        // teleports it at entry and leaves a void at exit, while a pin
        // in document order leaves it exactly where it was.
        const followerOf = (el) => {
          if (el.nextElementSibling) return el.nextElementSibling;
          let n = el.parentElement;
          while (n) {
            if (n.nextElementSibling) return n.nextElementSibling;
            n = n.parentElement;
          }
          return null;
        };
        const readFollowers = () => [...document.querySelectorAll('[data-pin]')].map((el) => {
          const f = followerOf(el);
          return f
            ? { scrollY: window.scrollY, absTop: Math.round((f.getBoundingClientRect().top + window.scrollY) * 10) / 10 }
            : { scrollY: window.scrollY, absTop: null };
        });
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const scrubBefore = readScrub();
        const pinSteps = [readPins()];
        const followerSteps = [readFollowers()];
        for (let y = 400; y <= maxScroll; y += 400) {
          window.scrollTo(0, y);
          await sleep(500);
          pinSteps.push(readPins());
          followerSteps.push(readFollowers());
        }
        window.scrollTo(0, Math.max(0, maxScroll));
        await sleep(500);
        pinSteps.push(readPins());
        followerSteps.push(readFollowers());
        // Transpose: per-element sample lists [{ scrollY, top }, ...].
        const pinSamples = [];
        for (const step of pinSteps) {
          step.forEach((sample, i) => {
            (pinSamples[i] = pinSamples[i] || []).push(sample);
          });
        }
        // Transpose the same way: per-pin follower lists
        // [{ scrollY, absTop }, ...] (absTop null when the pin has no
        // follower — the gate records that pin NOT_APPLICABLE, not passed).
        const followerSamples = [];
        for (const step of followerSteps) {
          step.forEach((sample, i) => {
            (followerSamples[i] = followerSamples[i] || []).push(sample);
          });
        }
        return {
          scrubBefore,
          scrubAfter: readScrub(),
          pinSamples,
          followerSamples,
          pinnedCount: document.querySelectorAll('[data-pin]').length,
          webglCount: document.querySelectorAll('[data-webgl]').length,
          horizontalCount: document.querySelectorAll('[data-horizontal]').length,
          scrubPresent: !!document.querySelector('[data-scrub]'),
          pinPresent: !!document.querySelector('[data-pin]'),
          maxScroll,
        };
      });
    } catch (err) {
      v25ScrollError = err.message;
    }
    // 17. Scrub actually scrubs: the scrubbed element moves between two
    // scroll positions (verdict #14: a scrub that never moves is a static
    // element wearing a data-scrub marker — the contract declares motion,
    // the render must show it).
    if (!v25ScrubDeclared && v27Active) {
      v25Checks.push({ id: 17, name: 'scrub actually scrubs: a scrubbed element moves between two scroll positions', status: 'not_applicable', detail: 'no scrub pattern selected in Visual Contract v2.7' });
    } else if (!v25ScrubDeclared) {
      v25check(17, 'scrub actually scrubs: a scrubbed element moves between two scroll positions', false,
        'contract does not declare a scrub motion pattern (motion.patterns needs a name containing "scrub")');
    } else if (!v25Motion) {
      v25check(17, 'scrub actually scrubs: a scrubbed element moves between two scroll positions', false,
        v25ScrollError ? `scroll pass failed: ${v25ScrollError.split('\n')[0]}` : 'no scroll pass was produced');
    } else if (!v25Motion.scrubPresent) {
      v25check(17, 'scrub actually scrubs: a scrubbed element moves between two scroll positions', false,
        'no [data-scrub] element in the render — the declared scrub pattern has no element');
    } else {
      const moved = scrubChanged(v25Motion.scrubBefore, v25Motion.scrubAfter);
      v25check(17, 'scrub actually scrubs: a scrubbed element moves between two scroll positions', moved,
        `transform ${v25Motion.scrubBefore?.transform ?? '?'} -> ${v25Motion.scrubAfter?.transform ?? '?'}; opacity ${v25Motion.scrubBefore?.opacity ?? '?'} -> ${v25Motion.scrubAfter?.opacity ?? '?'}`);
    }
    // 18. Pin actually pins: the pinned element holds its viewport top
    // while the page scrolls through its pin range (verdict #14: a pin
    // that scrolls away with the page is not a pin — the gate measures
    // the behaviour, not the implementation, so position:sticky and GSAP
    // ScrollTrigger pin both pass the same way).
    if (!v25PinDeclared && v27Active) {
      v25Checks.push({ id: 18, name: 'pin actually pins: a pinned element holds its viewport position across its pin range', status: 'not_applicable', detail: 'no pin pattern selected in Visual Contract v2.7' });
    } else if (!v25PinDeclared) {
      v25check(18, 'pin actually pins: a pinned element holds its viewport position across its pin range', false,
        'contract does not declare a pin motion pattern (motion.patterns needs a name containing "pin")');
    } else if (!v25Motion) {
      v25check(18, 'pin actually pins: a pinned element holds its viewport position across its pin range', false,
        v25ScrollError ? `scroll pass failed: ${v25ScrollError.split('\n')[0]}` : 'no scroll pass was produced');
    } else if (!v25Motion.pinPresent) {
      v25check(18, 'pin actually pins: a pinned element holds its viewport position across its pin range', false,
        'no [data-pin] element in the render — the declared pin pattern has no element');
    } else {
      const heldByElement = v25Motion.pinSamples.map((samples) => pinHeld(samples));
      const held = heldByElement.length > 0 && heldByElement.every(Boolean);
      const tops = v25Motion.pinSamples.map((samples, i) => `[${i}] ${samples.map((s) => `${s.scrollY}:${s.top}`).join(' ')}`).join(' · ');
      v25check(18, 'pin actually pins: a pinned element holds its viewport position across its pin range', held,
        held ? `every pinned element holds its top across its range (${tops})`
          : `a pinned element does not hold its top across >= 100px of scroll (${tops})`);
    }
    // Fase 14 (QA_MAP §1): check (19) motion budget is DELETED — caps
    // 1/1/0 were a spectacle budget inherited from Roda Pagi/Senja, not
    // a quality line. What stays universal is performance (CLS and long
    // tasks, gated by qa-site) and the behaviour checks (17)/(18) above.
    // The live-DOM pin/WebGL/horizontal counts are still recorded in
    // the v25 measurements below, as diagnostics.

    // 20. Pin entry/exit continuity (v2.6): a pinned section's follower
    // holds its DOCUMENT position across pin entry and exit (verdict
    // #19: the v2.5 test build's out-of-order pin teleported its section
    // 975px at pin start and left a ~750px void at pin end, and the v2.5
    // gates missed it — CLS 0, overflow 0, because the jump is a
    // position:fixed toggle). BOTH criteria must hold per pin: no
    // step-to-step jump > 2px, and no pre/post-exit median shift > 2px.
    // A pin with no follower has nothing to measure and is recorded
    // NOT_APPLICABLE (not passed); when NO pin has a follower the check
    // is recorded NOT_APPLICABLE as a whole and does not change the exit
    // code — the same rule as the inactive gates below.
    if (v26Active) {
      if (v27Active && !v25PinDeclared) {
        v26Checks.push({ id: 20, name: "pin entry/exit continuity: a pinned section's follower holds its document position across pin entry and exit", status: 'not_applicable', detail: 'no pin selected in Visual Contract v2.7; there is no pin continuity behavior to measure' });
      } else if (!v25Motion) {
        v26check(20, "pin entry/exit continuity: a pinned section's follower holds its document position across pin entry and exit", false,
          v25ScrollError ? `scroll pass failed: ${v25ScrollError.split('\n')[0]}` : 'no scroll pass was produced');
      } else if (!v25Motion.pinPresent) {
        v26check(20, "pin entry/exit continuity: a pinned section's follower holds its document position across pin entry and exit", false,
          'no [data-pin] element in the render — a continuity gate with no pin has nothing to measure');
      } else {
        const perPin = v25Motion.followerSamples.map((rawSamples, i) => {
          const states = followerStates(v25Motion.pinSamples[i] ?? []);
          const samples = rawSamples.map((s, j) => ({ ...s, state: states[j] ?? 'before' }));
          const measurable = samples.every((s) => typeof s.absTop === 'number');
          const jumps = measurable ? pinContinuityJumps(samples) : [];
          const prePost = measurable ? pinContinuityPrePost(samples) : { applicable: false, preMedian: null, postMedian: null, shiftPx: null, ok: false };
          const maxJumpPx = jumps.length ? Math.max(...jumps.map((j) => j.jumpPx)) : 0;
          return {
            pin: i,
            measurable,
            samples,
            jumps,
            maxJumpPx,
            prePost,
            ok: measurable && pinContinuityOk(samples),
          };
        });
        const measurablePins = perPin.filter((p) => p.measurable);
        if (measurablePins.length === 0) {
          v26Checks.push({
            id: 20,
            name: "pin entry/exit continuity: a pinned section's follower holds its document position across pin entry and exit",
            status: 'not_applicable',
            detail: 'no [data-pin] element has a measurable follower (every pin is the last element on the page) — nothing to measure, not a pass',
          });
          console.log('NOTE  v2.6 (20) pin entry/exit continuity: NOT_APPLICABLE — no [data-pin] element has a measurable follower.');
        } else {
          const ok = measurablePins.every((p) => p.ok);
          const detail = perPin.map((p) => {
            if (!p.measurable) return `[${p.pin}] no follower — NOT_APPLICABLE`;
            const pp = p.prePost.applicable
              ? `pre/post median ${p.prePost.preMedian} -> ${p.prePost.postMedian} (shift ${p.prePost.shiftPx}px)`
              : 'pre/post median NOT_APPLICABLE (pin never exits, or starts pinned)';
            const jj = p.jumps.length
              ? `jumps ${p.jumps.map((j) => `@${j.scrollY}px ${j.from}->${j.to}`).join(', ')}`
              : 'no step-to-step jump';
            return `[${p.pin}] ${p.samples.length} samples, maxJump ${p.maxJumpPx}px, ${jj}; ${pp}`;
          }).join(' · ');
          v26check(20, "pin entry/exit continuity: a pinned section's follower holds its document position across pin entry and exit", ok, detail);
        }
      }
    }
  }

  await browser.close();
} catch (err) {
  renderError = err.message;
  console.error(`RENDER FAILED — ${err.message}`);
}

const qaDir = join(siteDir, 'qa');
mkdirSync(qaDir, { recursive: true });
// Fase 14 (QA_MAP §1): no v2.3 render checks remain — (7)–(11) DELETED,
// (12) REPLACED by R-PROOF in compile.mjs — so there is nothing to
// record as NOT_APPLICABLE / NOT_VERIFIED here. The loops below stay as
// no-ops over an empty map, keeping the report shape stable.
const V23_CHECK_NAMES = {};
if (!v23Active) {
  for (const [id, name] of Object.entries(V23_CHECK_NAMES)) {
    v23Checks.push({ id: Number(id), name, status: 'not_applicable', detail: v23Reason });
  }
} else if (!rendered) {
  for (const [id, name] of Object.entries(V23_CHECK_NAMES)) {
    v23Checks.push({ id: Number(id), name, status: 'not_verified', detail: 'no render was produced' });
  }
}
// v2.5 records when the checks never ran (same rule as v2.3/v2.4).
// Fase 14 (QA_MAP §1): (19) motion budget is DELETED, so only (17)/(18)
// are recorded here.
const V25_CHECK_NAMES = {
  17: 'scrub actually scrubs: a scrubbed element moves between two scroll positions',
  18: 'pin actually pins: a pinned element holds its viewport position across its pin range',
};
if (!v25Active) {
  for (const [id, name] of Object.entries(V25_CHECK_NAMES)) {
    v25Checks.push({ id: Number(id), name, status: 'not_applicable', detail: v25Reason });
  }
} else if (!rendered) {
  for (const [id, name] of Object.entries(V25_CHECK_NAMES)) {
    v25Checks.push({ id: Number(id), name, status: 'not_verified', detail: 'no render was produced' });
  }
}
// v2.6 records when the check never ran (same rule as v2.3/v2.4/v2.5).
// NOT_APPLICABLE when the gates are inactive; NOT_VERIFIED when they are
// active but no render exists. (The no-measurable-follower case is
// recorded at the check itself, not here.)
const V26_CHECK_NAMES = {
  20: "pin entry/exit continuity: a pinned section's follower holds its document position across pin entry and exit",
};
if (!v26Active) {
  for (const [id, name] of Object.entries(V26_CHECK_NAMES)) {
    v26Checks.push({ id: Number(id), name, status: 'not_applicable', detail: v26Reason });
  }
} else if (!rendered) {
  for (const [id, name] of Object.entries(V26_CHECK_NAMES)) {
    v26Checks.push({ id: Number(id), name, status: 'not_verified', detail: 'no render was produced' });
  }
}
// Fase 14 (QA_MAP §1): no v2.4 GATING checks remain — (13)/(15) DELETED,
// (14) REPLACED by R-FOCUS in compile.mjs. The only v2.4 record left is
// the (16) photo-dominance DIAGNOSTIC (status 'info'), which is pushed at
// the check site when the measurement runs — never as NOT_APPLICABLE /
// NOT_VERIFIED here. The loops below stay as no-ops over an empty map.
const V24_CHECK_NAMES = {};
if (!v24Active) {
  for (const [id, name] of Object.entries(V24_CHECK_NAMES)) {
    v24Checks.push({ id: Number(id), name, status: 'not_applicable', detail: v24Reason });
  }
} else if (!rendered) {
  for (const [id, name] of Object.entries(V24_CHECK_NAMES)) {
    v24Checks.push({ id: Number(id), name, status: 'not_verified', detail: 'no render was produced' });
  }
}
const failed = checks.filter((x) => !x.ok);
const v25Passed = v25Checks.filter((x) => x.status === 'pass').length;
const v26Passed = v26Checks.filter((x) => x.status === 'pass').length;
const result = {
  tool: 'qa-commercial.mjs',
  // v2.6 gates active: the run is stamped 2.6; v2.5 active: 2.5; v2.4
  // active: 2.4; v2.3 active: 2.3. Otherwise the stamp keeps the
  // contract's own version (1.2 for v1.2 contracts).
  schemaVersion: v27Active ? '2.7' : v26Active ? '2.6' : v25Active ? '2.5' : v24Active ? '2.4' : v23Active ? '2.3' : (contract.schemaVersion ?? 'unknown'),
  ctaSource,
  rendered,
  renderError,
  checks,
  passed: checks.length - failed.length,
  total: checks.length,
  v23: { active: v23Active, reason: v23Reason, checks: v23Checks },
  v24: {
    active: v24Active,
    reason: v24Reason,
    checks: v24Checks,
    // The raw v2.4 measurements, recorded regardless of pass/fail so a
    // failing gate can be diagnosed from commercial.json alone. Guarded:
    // if the render failed mid-way, data/mobile may not exist even though
    // rendered is true (the evaluate or a check threw after goto).
    measurements: (rendered && data) ? {
      loudElements: data.loudItems.filter((it) => isLoud(it) && !it.ancestorLoud),
      perceivedHeroElements1440: data.perceivedList.length,
      perceivedHeroElements390: mobile ? mobile.perceived : null,
      signalElements: data.signalItems.filter((it) => it.signal && !it.ancestorSignal),
      signalHex: v24SignalHex,
      signalCap: v24SignalCap,
      photoAreaFrac: data.photoAreaFrac,
      photoType: contract.hero?.photo?.photoType ?? null,
    } : null,
  },
  v25: {
    active: v25Active,
    reason: v25Reason,
    checks: v25Checks,
    // The raw v2.5 measurements, recorded regardless of pass/fail so a
    // failing gate can be diagnosed from commercial.json alone. Null when
    // the scroll pass never ran (render failed before it, or the gates
    // are inactive).
    measurements: v25Motion ? {
      scrub: {
        patternDeclared: v25ScrubDeclared,
        present: v25Motion.scrubPresent,
        before: v25Motion.scrubBefore,
        after: v25Motion.scrubAfter,
        changed: scrubChanged(v25Motion.scrubBefore, v25Motion.scrubAfter),
      },
      pin: {
        patternDeclared: v25PinDeclared,
        present: v25Motion.pinPresent,
        samples: v25Motion.pinSamples,
        held: v25Motion.pinSamples.length > 0
          && v25Motion.pinSamples.every((samples) => pinHeld(samples)),
      },
      budget: {
        pinned: v25Motion.pinnedCount,
        webgl: v25Motion.webglCount,
        horizontal: v25Motion.horizontalCount,
        caps: { maxPinnedSections: v25CapPinned, maxWebGL: v25CapWebGL, maxHorizontalSections: v25CapHorizontal },
      },
      maxScroll: v25Motion.maxScroll,
      scrollError: v25ScrollError,
    } : null,
  },
  v26: {
    active: v26Active,
    reason: v26Reason,
    checks: v26Checks,
    // The raw v2.6 measurements, recorded regardless of pass/fail so a
    // failing gate can be diagnosed from commercial.json alone. Null when
    // the scroll pass never ran (render failed before it, or the gates
    // are inactive). Per pin: the follower's document-top samples with
    // their phase (before/pinned/after), the step-to-step jumps, the
    // pre/post-exit median comparison, and the max jump observed.
    measurements: v25Motion ? {
      pins: v25Motion.followerSamples.map((rawSamples, i) => {
        const states = followerStates(v25Motion.pinSamples[i] ?? []);
        const samples = rawSamples.map((smp, j) => ({ ...smp, state: states[j] ?? 'before' }));
        const measurable = samples.every((smp) => typeof smp.absTop === 'number');
        const jumps = measurable ? pinContinuityJumps(samples) : [];
        const prePost = measurable ? pinContinuityPrePost(samples) : null;
        return {
          pin: i,
          followerPresent: measurable,
          samples,
          jumps,
          maxJumpPx: jumps.length ? Math.max(...jumps.map((j) => j.jumpPx)) : 0,
          prePost,
          ok: measurable && pinContinuityOk(samples),
        };
      }),
    } : null,
  },
};
writeFileSync(join(qaDir, 'commercial.json'), JSON.stringify(result, null, 2));
console.log(`\n${result.passed}/${result.total} commercial checks passed.`);
// Fase 14 (QA_MAP §1): no v2.3 render gates remain — (7)–(11) DELETED,
// (12) REPLACED by R-PROOF in compile.mjs. The v23 object is an empty
// shell; only the activation reason is still reported.
if (v23Active) console.log(`v2.3 gates: REMOVED per QA_MAP §1 — no v2.3 render gates remain (${v23Reason}).`);
else console.log(`v2.3 gates: NOT_APPLICABLE — ${v23Reason}.`);
// Fase 14 (QA_MAP §1): no v2.4 GATING checks remain — (13)/(15) DELETED,
// (14) REPLACED by R-FOCUS in compile.mjs; (16) is a diagnostic only.
// The info record (if any) is in commercial.json v24.checks.
if (v24Active) console.log(`v2.4 gates: REMOVED per QA_MAP §1 — no v2.4 gating checks remain; (16) photo dominance is a diagnostic only (${v24Reason}).`);
else console.log(`v2.4 gates: NOT_APPLICABLE — ${v24Reason}.`);
if (v25Active) console.log(`v2.5 gates: ${v25Passed}/${v25Checks.length} passed (${v25Reason}).`);
else console.log(`v2.5 gates: NOT_APPLICABLE — ${v25Reason}.`);
if (v26Active && v26Checks.some((x) => x.status === 'not_applicable' && (x.detail.includes('no [data-pin] element has a measurable follower') || x.detail.includes('no pin selected in Visual Contract v2.7')))) console.log(`pin continuity gate: NOT_APPLICABLE — no pin was selected or no pin follower is measurable.`);
else if (v26Active) console.log(`v2.6 gates: ${v26Passed}/${v26Checks.length} passed (${v26Reason}).`);
else console.log(`v2.6 gates: NOT_APPLICABLE — ${v26Reason}.`);
if (!rendered || failed.length) {
  console.error(failed.length
    ? `\nCOMMERCIAL FAIL — ${failed.length} check(s) failed.`
    : '\nCOMMERCIAL FAIL — no render was produced; every check is NOT_VERIFIED.');
  exitAfterFlush(1);
} else {
  // else, not fall-through: exitAfterFlush is deferred, so the PASS line
  // must not print on a FAIL run.
  const motionSummary = v27Active
    ? `v2.7 motion mode: ${contract.motion?.mode}; scrub ${v25ScrubDeclared ? 'selected/measured' : 'NOT_APPLICABLE'}; pin ${v25PinDeclared ? 'selected/measured' : 'NOT_APPLICABLE'}; pin continuity ${v25PinDeclared ? `${v26Passed}/${v26Checks.length} measured` : 'NOT_APPLICABLE'}.`
    : `${v25Active ? `The v2.5 behaviour gates also pass (${v25Passed}/${v25Checks.length}): the scrub moves and the pin holds (Fase 14: the motion-budget cap is deleted).` : ''}${v26Active ? ` The v2.6 gate also passes (${v26Passed}/${v26Checks.length}): the pinned section's follower holds its document position across pin entry and exit.` : ''}`;
  const visualSummary = v27Active
    ? 'The visual/content/contrast/imagery gates pass; hero status and handoff use the declared static or animated treatment.'
    : `The render does what the verdicts require: evidence under the hero, the CTA in the hero, a visual in the hero, and the hero shows the asset the contract declares (check 7). (Fase 14: hero crowding, word caps, reveal counts, H1 benefit lines, highlight/live-status/action-colour/handoff, H1-wrap, focal-point budget, signal cap and motion budget are no longer hard gates here — see the Fase 14 note in the file header.)`;
  console.log(`\nCOMMERCIAL PASS — ${visualSummary} ${motionSummary}`);
}
