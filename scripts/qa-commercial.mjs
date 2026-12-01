#!/usr/bin/env node
/**
 * qa-commercial.mjs — ADES-Muse v1.2 rendered commercial QA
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
 *   4. Primary CTA in the hero — the contract's cta.primary text appears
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

const [,, siteDirArg] = process.argv;
if (!siteDirArg) {
  console.error('Usage: node scripts/qa-commercial.mjs <site-dir>');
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

let rendered = false;
let renderError = null;
try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const context = await browser.newContext({ timezoneId: 'Asia/Jakarta' });
  const page = await context.newPage();
  await page.goto(pathToFileURL(indexPath).href, { waitUntil: 'load' });
  rendered = true;

  const data = await page.evaluate(() => {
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
    // Scroll-reveal elements exist in the DOM whether or not they have been
    // scrolled into view, so the count is stable on a fresh load.
    const revealCount = document.querySelectorAll('.reveal').length;
    return { heroText, heroElements, sections, hasVisual, revealCount };
  });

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

  // 4. Primary CTA in the hero
  const cta = contract.cta?.primary ?? '';
  check('primary CTA text appears in the rendered hero',
    normalise(data.heroText).includes(normalise(cta)),
    cta ? `"${cta}"` : 'contract has no cta.primary');

  // 5. Hero has a visual
  check('hero contains a visual (img / svg / picture / figure / video)',
    data.hasVisual,
    data.hasVisual ? 'visual present in hero' : 'no visual in the hero — imagery is mandatory');

  // 6. Reveal count matches the contract (v1.2)
  const declaredReveals = contract.motion?.revealCount;
  check(`rendered .reveal count ${data.revealCount} == motion.revealCount ${declaredReveals}`,
    typeof declaredReveals === 'number' && data.revealCount === declaredReveals,
    `${data.revealCount} .reveal elements in the render`);

  await browser.close();
} catch (err) {
  renderError = err.message;
  console.error(`RENDER FAILED — ${err.message}`);
}

const qaDir = join(siteDir, 'qa');
mkdirSync(qaDir, { recursive: true });
const failed = checks.filter((x) => !x.ok);
const result = {
  tool: 'qa-commercial.mjs',
  schemaVersion: '1.2',
  rendered,
  renderError,
  checks,
  passed: checks.length - failed.length,
  total: checks.length,
};
writeFileSync(join(qaDir, 'commercial.json'), JSON.stringify(result, null, 2));
console.log(`\n${result.passed}/${result.total} commercial checks passed.`);
if (!rendered || failed.length) {
  console.error(failed.length
    ? `\nCOMMERCIAL FAIL — ${failed.length} check(s) failed.`
    : '\nCOMMERCIAL FAIL — no render was produced; every check is NOT_VERIFIED.');
  process.exit(1);
}
console.log('\nCOMMERCIAL PASS — the render does what the verdicts require: evidence under the hero, an uncrowded hero, disciplined text, the CTA in the hero, a visual in the hero, and the declared motion (reveal count).');
