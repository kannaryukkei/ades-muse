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
 *   3. Text discipline — every <section>'s visible word count is at most
 *      text.maxWordsPerSection. Too much text makes visitors scroll
 *      mindlessly past crowded content (owner verdict 9). Repeated
 *      decorative content (ticker track, aria-hidden duplicates) is
 *      excluded from the count.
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
const siteDirArg = argv.find((a) => !a.startsWith('--'));
if (!siteDirArg) {
  console.error('Usage: node scripts/qa-commercial.mjs <site-dir> [--v23]');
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
const v23Active = v23Flag || String(contract.schemaVersion) === '2.3';
const v23Reason = v23Flag && String(contract.schemaVersion) !== '2.3'
  ? `--v23 flag passed (contract schemaVersion ${contract.schemaVersion ?? 'unknown'})`
  : String(contract.schemaVersion) === '2.3'
    ? 'contract schemaVersion 2.3'
    : `contract schemaVersion ${contract.schemaVersion ?? 'unknown'} and no --v23 flag`;
// v2.3 check records: { id, name, status, detail }. When the gates are
// inactive every entry is NOT_APPLICABLE; when active they mirror the
// appended checks (pass/fail) or NOT_VERIFIED if no render was produced.
const v23Checks = [];
function v23check(id, name, ok, detail = '') {
  const rec = { id, name, status: ok ? 'pass' : 'fail', detail };
  v23Checks.push(rec);
  // Reuse the normal check() line so the console shows one stream; the
  // v23 object in commercial.json carries the structured record.
  check(`v2.3 (${id}) ${name}`, ok, detail);
  return ok;
}

let rendered = false;
let renderError = null;
let ctaSource = 'none';
try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const context = await browser.newContext({ timezoneId: 'Asia/Jakarta' });
  const page = await context.newPage();
  await page.goto(pathToFileURL(indexPath).href, { waitUntil: 'load' });
  rendered = true;

  // The primary CTA label (check 4) is derived BEFORE the evaluate:
  // the v2.3 CTA-colour measurement (check 10) needs it as an argument.
  // (v2.1: canonical location is hero.primaryCTA.label; fall back to
  // cta.primary for v1.2 contracts, which keep the top-level cta object.)
  const cta = contract.hero?.primaryCTA?.label ?? contract.cta?.primary ?? '';
  ctaSource = contract.hero?.primaryCTA?.label ? 'hero.primaryCTA.label'
    : contract.cta?.primary ? 'cta.primary (v1.2 contract)' : 'none';

  const data = await page.evaluate((ctaLabel) => {
    const hero = document.querySelector('section.hero') || document.querySelector('.hero');
    const heroText = hero ? hero.innerText : '';
    // Visible block-level elements in the hero: the wrap's children plus
    // the hero's own non-wrap children (decorative visual, ticker).
    let heroElements = 0;
    if (hero) {
      for (const child of hero.children) {
        if (child.classList.contains('wrap')) {
          heroElements += [...child.children].filter(
            (el) => getComputedStyle(el).display !== 'none',
          ).length;
        } else if (getComputedStyle(child).display !== 'none') {
          heroElements += 1;
        }
      }
    }
    // Visible word count per section, excluding repeated decorative content.
    const sections = [...document.querySelectorAll('section')].map((sec) => {
      const clone = sec.cloneNode(true);
      clone.querySelectorAll('.ticker-track, [aria-hidden="true"], script, style').forEach((el) => el.remove());
      const words = (clone.innerText || '').split(/\s+/).filter(Boolean).length;
      return { name: sec.className || sec.id || 'section', words };
    });
    const hasVisual = hero ? !!hero.querySelector('img, svg, picture, figure, video') : false;
    // First image inside the hero, resolved against the page URL (check 7).
    const heroImg = hero ? hero.querySelector('img') : null;
    const heroImgSrc = heroImg && heroImg.getAttribute('src')
      ? new URL(heroImg.getAttribute('src'), location.href).pathname : '';
    // Scroll-reveal elements exist in the DOM whether or not they have been
    // scrolled into view, so the count is stable on a fresh load.
    const revealCount = document.querySelectorAll('.reveal').length;
    // ---- v2.3 measurements (teardown §6, proposals 1/2/5) ----
    // H1 lines: per-line spans when the H1 uses them, else <br>-separated
    // lines (colour then falls back to the H1's own colour — a <br>-only
    // H1 cannot carry a per-line highlight). One unbroken line is NOT
    // separable: a highlight on it cannot be verified.
    const h1 = hero ? hero.querySelector('h1') : document.querySelector('h1');
    let h1Lines = [];
    let h1Separable = false;
    if (h1) {
      const spans = [...h1.querySelectorAll('span')];
      const hasBr = !!h1.querySelector('br');
      h1Separable = hasBr || spans.length > 1;
      const baseColor = getComputedStyle(h1).color;
      if (spans.length) {
        h1Lines = spans.map((s) => ({ text: s.innerText.trim(), color: getComputedStyle(s).color }));
      } else if (hasBr) {
        h1Lines = h1.innerText.split('\n').map((t) => t.trim()).filter(Boolean)
          .map((t) => ({ text: t, color: baseColor }));
      } else {
        h1Lines = [{ text: h1.innerText.trim(), color: baseColor }];
      }
    }
    // Live-status indicator in the hero: a running CSS animation, or a
    // dot/pulse/live class (Arunika's pulsing green dot; Senja has a
    // static status line and no indicator).
    let liveIndicator = null;
    if (hero) {
      const cand = [...hero.querySelectorAll('*')].find((el) => {
        if (getComputedStyle(el).animationName !== 'none') return true;
        return /dot|pulse|live/i.test(el.className || '');
      });
      if (cand) {
        liveIndicator = getComputedStyle(cand).animationName !== 'none'
          ? `animated element .${String(cand.className).split(' ')[0] || cand.tagName.toLowerCase()}`
          : `class "${String(cand.className).split(' ')[0] || cand.tagName.toLowerCase()}" contains dot/pulse/live`;
      }
    }
    // Primary CTA's rendered background: the element whose text matches
    // the CTA label (exact match first, then contains). Its own
    // background if opaque, else the nearest ancestor's — a CTA whose
    // colour lives on a wrapper is still that colour to the eye.
    let primaryCtaBg = null;
    let primaryCtaFound = null;
    if (ctaLabel) {
      const norm = (s) => s.trim().toLowerCase();
      const els = [...document.querySelectorAll('a, button')];
      const el = els.find((e) => norm(e.innerText) === norm(ctaLabel))
        || els.find((e) => norm(e.innerText).includes(norm(ctaLabel)));
      if (el) {
        primaryCtaFound = `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0] || '(no class)'} "${el.innerText.trim().slice(0, 40)}"`;
        let node = el;
        while (node && node !== document.documentElement) {
          const bg = getComputedStyle(node).backgroundColor;
          if (bg && !/^rgba?\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)$/.test(bg) && bg !== 'transparent') {
            primaryCtaBg = bg;
            break;
          }
          node = node.parentElement;
        }
      }
    }
    // Handoff directly below the hero: the hero's next sibling, or the
    // first child of the section following it (Arunika's amber marquee
    // is its own block right under the hero; Senja's hero just stops).
    let handoff = null;
    const HANDOFF_SEL = '.marquee-track, [class*="marquee"], [class*="ticker"]';
    if (hero) {
      if (hero.nextElementSibling && hero.nextElementSibling.matches(HANDOFF_SEL)) {
        handoff = 'next sibling of the hero';
      } else {
        const heroSection = hero.closest('section') || hero;
        const secs = [...document.querySelectorAll('section')];
        const next = secs[secs.indexOf(heroSection) + 1];
        if (next && next.firstElementChild && next.firstElementChild.matches(HANDOFF_SEL)) {
          handoff = 'first child of the section following the hero';
        }
      }
    }
    // Proof in the render: captioned gallery figures, FAQ items, and
    // the identifiers of every section (process-section match is done
    // in Node against the contract's proof.processSection).
    const galleryFigures = [...document.querySelectorAll('figure')]
      .filter((f) => f.querySelector('img') && f.querySelector('figcaption')).length;
    const faqCount = document.querySelectorAll('details, .faq-item').length;
    const sectionIdentifiers = [...document.querySelectorAll('section')].map((sec) => ({
      id: sec.id || '',
      name: sec.className || '',
      heading: (sec.querySelector('h2')?.textContent || '').trim(),
    }));
    return {
      heroText, heroElements, sections, hasVisual, revealCount, heroImgSrc,
      h1Text: h1 ? h1.innerText : '', h1Lines, h1Separable,
      liveIndicator, primaryCtaBg, primaryCtaFound, handoff,
      pageText: document.body.innerText || '',
      galleryFigures, faqCount, sectionIdentifiers,
    };
  }, cta);

  // 1. Hero evidence
  const evidence = contract.hero?.evidence ?? '';
  check('hero evidence text appears in the rendered hero',
    normalise(data.heroText).includes(normalise(evidence)),
    evidence ? `"${evidence}"` : 'contract has no hero.evidence');

  // 2. Hero element budget (1440px)
  const maxEl = contract.hero?.maxElements;
  check(`hero element count ${data.heroElements} <= maxElements ${maxEl} (1440px)`,
    typeof maxEl === 'number' && data.heroElements <= maxEl,
    `${data.heroElements} visible hero elements at 1440px`);

  // 2b. Same count at 390px (mobile hero is a re-composition, not a stack —
  // it must not be more crowded than the desktop hero).
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await page.evaluate(() => {
    const hero = document.querySelector('section.hero') || document.querySelector('.hero');
    if (!hero) return { elements: 0 };
    let n = 0;
    for (const child of hero.children) {
      if (child.classList.contains('wrap')) {
        n += [...child.children].filter((el) => getComputedStyle(el).display !== 'none').length;
      } else if (getComputedStyle(child).display !== 'none') {
        n += 1;
      }
    }
    return { elements: n };
  });
  check(`hero element count ${mobile.elements} <= maxElements ${maxEl} (390px)`,
    typeof maxEl === 'number' && mobile.elements <= maxEl,
    `${mobile.elements} visible hero elements at 390px`);

  // 3. Text discipline per section
  const cap = contract.text?.maxWordsPerSection;
  for (const s of data.sections) {
    check(`section "${s.name}" word count ${s.words} <= maxWordsPerSection ${cap}`,
      typeof cap === 'number' && s.words <= cap,
      `${s.words} words`);
  }

  // 4. Primary CTA in the hero — the label was derived before the
  // evaluate (check 10's colour measurement needs it there).
  check('primary CTA text appears in the rendered hero',
    normalise(data.heroText).includes(normalise(cta)),
    cta ? `"${cta}" (from ${ctaSource})` : 'contract has no primary CTA');

  // 5. Hero has a visual
  check('hero contains a visual (img / svg / picture / figure / video)',
    data.hasVisual,
    data.hasVisual ? 'visual present in hero' : 'no visual in the hero — imagery is mandatory');

  // 6. Reveal count matches the contract (v1.2)
  const declaredReveals = contract.motion?.revealCount;
  check(`rendered .reveal count ${data.revealCount} == motion.revealCount ${declaredReveals}`,
    typeof declaredReveals === 'number' && data.revealCount === declaredReveals,
    `${data.revealCount} .reveal elements in the render`);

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

  // ---- v2.3 checks (7)–(12) (teardown §6, proposals 1/2/5) ----
  // Run only when the gates are active; otherwise each is recorded
  // NOT_APPLICABLE in the v23 object below and never touches the
  // checks array or the exit code. When active and a contract field is
  // missing, the check FAILS with "contract does not declare ...".
  if (v23Active) {
    // 7. H1 benefit lines: every contract hero.h1Lines entry appears
    // in the rendered H1 (teardown §1: an H1 of benefit lines, not mood).
    const h1Lines = contract.hero?.h1Lines;
    if (!Array.isArray(h1Lines) || !h1Lines.length) {
      v23check(7, 'H1 benefit lines appear in the rendered H1', false,
        'contract does not declare hero.h1Lines');
    } else {
      const missing = h1Lines.filter((l) => !normalise(data.h1Text).includes(normalise(l)));
      v23check(7, 'H1 benefit lines appear in the rendered H1', missing.length === 0,
        missing.length ? `missing from the rendered H1: ${missing.map((l) => `"${l}"`).join(', ')}`
          : `${h1Lines.length} benefit line(s) in the H1`);
    }

    // 8. Highlighted line: the hero.highlightedLine-th line of the H1
    // has computed colour == hero.highlightColor AND differs from the
    // other lines' colours (teardown §1: one line highlighted, amber +
    // underline — a highlight the same colour as the rest is not one).
    const highlightedLine = contract.hero?.highlightedLine;
    const highlightColor = contract.hero?.highlightColor;
    if (typeof highlightedLine !== 'number' || !highlightColor) {
      v23check(8, 'highlighted H1 line uses hero.highlightColor', false,
        'contract does not declare hero.highlightedLine / hero.highlightColor');
    } else if (!data.h1Separable) {
      v23check(8, 'highlighted H1 line uses hero.highlightColor', false,
        'H1 lines not separable — highlight cannot be verified');
    } else if (highlightedLine < 0 || highlightedLine >= data.h1Lines.length) {
      v23check(8, 'highlighted H1 line uses hero.highlightColor', false,
        `hero.highlightedLine ${highlightedLine} is out of range for ${data.h1Lines.length} H1 line(s)`);
    } else {
      const want = hexToRgb(highlightColor);
      const got = parseRgbTriplet(data.h1Lines[highlightedLine].color);
      const others = data.h1Lines.filter((_, i) => i !== highlightedLine).map((l) => l.color);
      const differs = others.every((c) => c !== data.h1Lines[highlightedLine].color);
      v23check(8, 'highlighted H1 line uses hero.highlightColor',
        !!want && sameRgb(want, got) && differs,
        !want ? `"${highlightColor}" is not a hex colour`
          : !sameRgb(want, got) ? `line ${highlightedLine} renders as ${data.h1Lines[highlightedLine].color}, expected ${highlightColor}`
            : !differs ? `line ${highlightedLine} is ${highlightColor} but so is another line — the highlight does not stand out`
              : `line ${highlightedLine} "${data.h1Lines[highlightedLine].text}" is ${highlightColor}, other lines differ`);
    }

    // 9. Live status: the contract's hero.liveStatus text appears in
    // the hero AND an animated indicator exists there (teardown §1:
    // Arunika's pulsing "BUKA HARI INI" pill; Senja's status line is
    // static text under the CTA).
    const liveStatus = contract.hero?.liveStatus;
    if (!liveStatus) {
      v23check(9, 'live status text + animated indicator in the hero', false,
        'contract does not declare hero.liveStatus');
    } else {
      const textFound = normalise(data.heroText).includes(normalise(liveStatus));
      v23check(9, 'live status text + animated indicator in the hero',
        textFound && !!data.liveIndicator,
        !textFound ? `"${liveStatus}" not found in the rendered hero`
          : !data.liveIndicator ? `"${liveStatus}" is present but no animated indicator (dot/pulse/live) exists in the hero`
            : `"${liveStatus}" + ${data.liveIndicator}`);
    }

    // 10. Action colour: the primary CTA's rendered background equals
    // hero.actionColor AND differs from hero.highlightColor (teardown
    // §1: the action gets its own colour — a third colour, not the
    // palette accent reused as a button).
    const actionColor = contract.hero?.actionColor;
    if (!actionColor) {
      v23check(10, 'primary CTA background is hero.actionColor', false,
        'contract does not declare hero.actionColor');
    } else if (!data.primaryCtaFound) {
      v23check(10, 'primary CTA background is hero.actionColor', false,
        `primary CTA "${cta || '(no CTA declared)'}" not found in the render`);
    } else {
      const want = hexToRgb(actionColor);
      const got = parseRgbTriplet(data.primaryCtaBg);
      const highlight = hexToRgb(highlightColor ?? '');
      v23check(10, 'primary CTA background is hero.actionColor',
        !!want && sameRgb(want, got) && !(highlight && sameRgb(want, highlight)),
        !want ? `"${actionColor}" is not a hex colour`
          : !got ? `CTA ${data.primaryCtaFound} has no opaque background colour to compare`
            : !sameRgb(want, got) ? `CTA renders as ${data.primaryCtaBg}, expected ${actionColor}`
              : highlight && sameRgb(want, highlight) ? `CTA background ${actionColor} is the same as hero.highlightColor — the action colour must differ from the highlight`
                : `CTA ${data.primaryCtaFound} renders ${actionColor}, distinct from highlight ${highlightColor}`);
    }

    // 11. Handoff: a marquee/ticker sits directly below the hero
    // (teardown §1: Arunika's hero does not end, it hands off to
    // motion; Senja's hero stops at a navy line).
    const handoff = contract.hero?.handoff;
    if (!handoff?.kind) {
      v23check(11, 'handoff (marquee/ticker) directly below the hero', false,
        'contract does not declare hero.handoff');
    } else {
      v23check(11, 'handoff (marquee/ticker) directly below the hero', !!data.handoff,
        data.handoff ? `${handoff.kind} found — ${data.handoff}` : `no marquee/ticker directly below the hero (declared kind: ${handoff.kind})`);
    }

    // 12. Proof in the render: named people, captioned gallery, FAQ,
    // process section (teardown §5: the honesty rule left a proof
    // vacuum — the fix is honest proof, built from real things).
    // NOTE (honest limit): names appearing anywhere on the page proves
    // the names are PRESENT, not that they are presented as people with
    // specialties — that presentation judgment belongs to the critique,
    // not to this check.
    const proof = contract.proof;
    if (!proof) {
      v23check(12, 'proof in the render (named people, gallery, FAQ, process)', false,
        'contract does not declare proof');
    } else {
      const subs = [];
      let ok = true;
      if (!Array.isArray(proof.namedPeople) || !proof.namedPeople.length) {
        ok = false;
        subs.push('contract does not declare proof.namedPeople');
      } else {
        const missing = proof.namedPeople.filter((p) => !normalise(data.pageText).includes(normalise(p.name)));
        if (missing.length) {
          ok = false;
          subs.push(`named people missing from the page: ${missing.map((p) => p.name).join(', ')}`);
        } else {
          subs.push(`${proof.namedPeople.length} named people present (${proof.namedPeople.map((p) => p.name).join(', ')})`);
        }
      }
      if (typeof proof.galleryMin !== 'number') {
        ok = false;
        subs.push('contract does not declare proof.galleryMin');
      } else if (data.galleryFigures < proof.galleryMin) {
        ok = false;
        subs.push(`captioned gallery figures ${data.galleryFigures} < galleryMin ${proof.galleryMin}`);
      } else {
        subs.push(`captioned gallery figures ${data.galleryFigures} >= ${proof.galleryMin}`);
      }
      if (typeof proof.faqMin !== 'number') {
        ok = false;
        subs.push('contract does not declare proof.faqMin');
      } else if (data.faqCount < proof.faqMin) {
        ok = false;
        subs.push(`FAQ items ${data.faqCount} < faqMin ${proof.faqMin}`);
      } else {
        subs.push(`FAQ items ${data.faqCount} >= ${proof.faqMin}`);
      }
      if (!proof.processSection) {
        ok = false;
        subs.push('contract does not declare proof.processSection');
      } else {
        const want = normalise(proof.processSection);
        const found = data.sectionIdentifiers.some((s) =>
          normalise(s.id).includes(want) || normalise(s.name).includes(want) || normalise(s.heading).includes(want));
        if (!found) {
          ok = false;
          subs.push(`no section matches processSection "${proof.processSection}"`);
        } else {
          subs.push(`process section "${proof.processSection}" exists`);
        }
      }
      v23check(12, 'proof in the render (named people, gallery, FAQ, process)', ok, subs.join(' · '));
    }
  }

  await browser.close();
} catch (err) {
  renderError = err.message;
  console.error(`RENDER FAILED — ${err.message}`);
}

const qaDir = join(siteDir, 'qa');
mkdirSync(qaDir, { recursive: true });
// v2.3 records when the checks never ran: NOT_APPLICABLE when the gates
// are inactive, NOT_VERIFIED when they are active but no render exists.
const V23_CHECK_NAMES = {
  7: 'H1 benefit lines appear in the rendered H1',
  8: 'highlighted H1 line uses hero.highlightColor',
  9: 'live status text + animated indicator in the hero',
  10: 'primary CTA background is hero.actionColor',
  11: 'handoff (marquee/ticker) directly below the hero',
  12: 'proof in the render (named people, gallery, FAQ, process)',
};
if (!v23Active) {
  for (const [id, name] of Object.entries(V23_CHECK_NAMES)) {
    v23Checks.push({ id: Number(id), name, status: 'not_applicable', detail: v23Reason });
  }
} else if (!rendered) {
  for (const [id, name] of Object.entries(V23_CHECK_NAMES)) {
    v23Checks.push({ id: Number(id), name, status: 'not_verified', detail: 'no render was produced' });
  }
}
const failed = checks.filter((x) => !x.ok);
const v23Passed = v23Checks.filter((x) => x.status === 'pass').length;
const result = {
  tool: 'qa-commercial.mjs',
  // v2.3 gates active: the run is stamped 2.3. Otherwise the stamp keeps
  // the contract's own version (1.2 for v1.2 contracts).
  schemaVersion: v23Active ? '2.3' : (contract.schemaVersion ?? 'unknown'),
  ctaSource,
  rendered,
  renderError,
  checks,
  passed: checks.length - failed.length,
  total: checks.length,
  v23: { active: v23Active, reason: v23Reason, checks: v23Checks },
};
writeFileSync(join(qaDir, 'commercial.json'), JSON.stringify(result, null, 2));
console.log(`\n${result.passed}/${result.total} commercial checks passed.`);
if (v23Active) console.log(`v2.3 gates: ${v23Passed}/${v23Checks.length} passed (${v23Reason}).`);
else console.log(`v2.3 gates: NOT_APPLICABLE — ${v23Reason}.`);
if (!rendered || failed.length) {
  console.error(failed.length
    ? `\nCOMMERCIAL FAIL — ${failed.length} check(s) failed.`
    : '\nCOMMERCIAL FAIL — no render was produced; every check is NOT_VERIFIED.');
  exitAfterFlush(1);
} else {
  // else, not fall-through: exitAfterFlush is deferred, so the PASS line
  // must not print on a FAIL run.
  console.log(`\nCOMMERCIAL PASS — the render does what the verdicts require: evidence under the hero, an uncrowded hero, disciplined text, the CTA in the hero, a visual in the hero, the declared motion (reveal count), and the hero shows the asset the contract declares (check 7).${v23Active ? ` The v2.3 gates also pass (${v23Passed}/${v23Checks.length}): benefit-line H1 with a highlighted line, live status, action-colour CTA, marquee handoff, and proof in the render.` : ''}`);
}
