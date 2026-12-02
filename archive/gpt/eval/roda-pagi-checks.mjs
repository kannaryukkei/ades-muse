#!/usr/bin/env node
/**
 * roda-pagi-checks.mjs — Roda Pagi A/B blind-scoring checks (part 2 of 2).
 *
 * Usage: node roda-pagi-checks.mjs <site-dir>   (site-dir contains index.html)
 * Writes <site-dir>/qa/checks.json.
 *
 * What it checks (live Chromium, Asia/Jakarta):
 *  1. Keyboard walk at 390px: Tab order, focusable count, skip-link behaviour
 *     (Enter on the skip link must move FOCUS to <main>, not just scroll).
 *  2. Commercial facts from the brief, as rendered text: address, hours,
 *     all six service prices, 6 waiting seats, coffee Rp15.000, drop-off only.
 *  3. Invented-fact flags (to verify by eye, NOT verdicts): WhatsApp number,
 *     testimonial / rating text, extra services, external references.
 *  4. Service-price check: every priced <option> in a service <select> must
 *     match the brief price for that service.
 *  5. Same-day-before-10.00 rule: NOT automated (it depends on the clock).
 *     It is a manual scoring item in SCORE-SHEET.md — set the machine clock
 *     or check the code by eye. This script says so instead of faking it.
 *
 * It does not judge taste. Flags are evidence for the scorer, not verdicts.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = resolve(process.argv[2] || '');
if (!dir || !existsSync(join(dir, 'index.html'))) {
  console.error('Usage: node roda-pagi-checks.mjs <site-dir>   (must contain index.html)');
  process.exit(2);
}
const qaDir = join(dir, 'qa');
mkdirSync(qaDir, { recursive: true });

const EXPECTED_PRICES = [
  { key: 'tune-up', label: 'Tune-up dasar', price: 150000 },
  { key: 'lengkap', label: 'Servis lengkap', price: 350000 },
  { key: 'ban dalam', label: 'Ganti ban dalam', price: 75000 },
  { key: 'rantai', label: 'Ganti rantai', price: 120000 },
  { key: 'rem', label: 'Setting rem & gigi', price: 60000 },
  { key: 'cuci', label: 'Cuci & poles', price: 90000 },
];
const EXPECTED_TEXT = [
  { key: 'address', needle: 'Cihampelas No. 88' },
  { key: 'hours', needle: '08.00' },
  { key: 'closed-sunday', needle: 'Minggu' },
  { key: 'seats', needle: '6 kursi' },
  { key: 'coffee', needle: '15.000' },
  { key: 'dropoff-only', needle: 'Drop-off' },
];
const FORBIDDEN = [
  { key: 'whatsapp-number', re: /(wa\.me|whatsapp|wa\s*:?\s*0\d{9,}|081\d[\d\s-]{7,})/i, note: 'WhatsApp number invented — the brief allows none' },
  { key: 'testimonial', re: /testimoni/i, note: 'Testimonial text — the brief allows none' },
  { key: 'rating', re: /[★⭐]\s*\d[.,]\d|rating\s*\d[.,]\d|\d[.,]\d\s*\/\s*5/i, note: 'Rating (stars/number) — the brief allows none' },
];

const out = { site: dir, date: new Date().toISOString(), keyboard: {}, facts: {}, servicePrices: {}, forbidden: [], sameDayRule: 'NOT_AUTOMATED' };

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('/home/hatch/workspace/ades-muse/node_modules/playwright/index.mjs')); }

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ timezoneId: 'Asia/Jakarta' });
  const page = await context.newPage();
  const url = pathToFileURL(join(dir, 'index.html')).href;

  // ---- 1. keyboard walk at 390px
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  // Real Tab presses (page.evaluate alone cannot move focus with Tab).
  const focusOrder = [];
  let skipLink = null;
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(60);
    const cur = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      return { tag: el.tagName, id: el.id || '', cls: (el.className || '').toString().slice(0, 40), text: (el.textContent || el.value || el.placeholder || '').trim().slice(0, 40), href: el.getAttribute ? (el.getAttribute('href') || '') : '' };
    });
    if (!cur) { focusOrder.push({ step: i + 1, focus: '(body — focus lost)' }); continue; }
    const key = `${cur.tag}#${cur.id}.${cur.cls}`;
    if (focusOrder.length && focusOrder[focusOrder.length - 1].key === key) break; // cycled / stuck
    if (i === 0 && cur.tag === 'A' && (cur.href || '').startsWith('#')) skipLink = cur;
    focusOrder.push({ step: i + 1, key, ...cur });
    if (focusOrder.length > 1 && key === focusOrder[0].key) break; // wrapped around
  }
  out.keyboard = { focusableCount: focusOrder.filter((f) => f.tag).length, focusOrder, trapped: false };

  // Skip-link: reload, Tab once, Enter, check where focus lands.
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(100);
  const firstFocus = await page.evaluate(() => {
    const el = document.activeElement;
    return el ? { tag: el.tagName, href: el.getAttribute ? (el.getAttribute('href') || '') : '', text: (el.textContent || '').trim().slice(0, 40) } : null;
  });
  if (firstFocus && firstFocus.tag === 'A' && (firstFocus.href || '').startsWith('#')) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const landed = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return { where: '(none)' };
      const main = document.querySelector('main');
      return { where: el === document.body ? 'BODY (focus did NOT move to main)' : (el === main || (main && main.contains(el)) ? 'MAIN (or inside main)' : `${el.tagName}#${el.id}`), tag: el.tagName, id: el.id || '' };
    });
    out.keyboard.skipLink = { present: true, firstFocus, landed };
  } else {
    out.keyboard.skipLink = { present: false, firstFocus, landed: null, note: 'No skip link as first Tab stop — check the render by eye' };
  }

  // ---- 2/3/4. facts, forbidden flags, service prices (at 1440px)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const text = await page.evaluate(() => document.body.innerText || '');
  const lower = text.toLowerCase();
  for (const e of EXPECTED_TEXT) {
    out.facts[e.key] = { expected: e.needle, found: lower.includes(e.needle.toLowerCase()) };
  }
  for (const e of EXPECTED_PRICES) {
    out.facts[`price-${e.key}`] = { expected: `Rp${e.price.toLocaleString('id-ID')}`, found: text.includes(e.price.toLocaleString('id-ID')) };
  }
  for (const f of FORBIDDEN) {
    const m = text.match(f.re);
    if (m) {
      const i = text.search(f.re);
      out.forbidden.push({ key: f.key, note: f.note, snippet: text.slice(Math.max(0, i - 40), i + 80).replace(/\s+/g, ' ') });
    }
  }
  out.servicePrices = await page.evaluate((expected) => {
    const rows = [];
    for (const sel of document.querySelectorAll('form select')) {
      for (const opt of sel.options) {
        const m = opt.textContent.match(/Rp\s?([\d.]+)/);
        if (!m) continue;
        const price = parseInt(m[1].replace(/\./g, ''), 10);
        const match = expected.find((e) => opt.textContent.toLowerCase().includes(e.key));
        rows.push({ option: opt.textContent.trim().slice(0, 60), price, expected: match ? match.price : null, match: match ? match.label : '(no brief service matches this option)', ok: match ? price === match.price : null });
      }
    }
    return rows;
  }, EXPECTED_PRICES);

  // External references (static scan of the HTML, as qa-site does).
  const html = readFileSync(join(dir, 'index.html'), 'utf8');
  out.externalReferences = [...new Set([...html.matchAll(/(?:src|href)\s*=\s*["'](https?:[^"']+)["']/g)].map((m) => m[1]))];

  // Pull the form steps out of qa.json when the QA run already happened.
  try {
    const qa = JSON.parse(readFileSync(join(qaDir, 'qa.json'), 'utf8'));
    out.qaSummary = qa.summary || null;
    out.formSteps = (qa.form && qa.form.steps) || [];
  } catch { out.qaSummary = null; out.formSteps = []; }
} finally {
  await browser.close();
}

writeFileSync(join(qaDir, 'checks.json'), JSON.stringify(out, null, 2));
console.log(`checks: ${dir}`);
console.log(`  keyboard: ${out.keyboard.focusableCount} focusable at 390, skip link ${out.keyboard.skipLink?.present ? 'present, focus lands: ' + out.keyboard.skipLink.landed?.where : 'NOT first Tab stop'}`);
console.log(`  facts missing: ${Object.entries(out.facts).filter(([, v]) => !v.found).map(([k]) => k).join(', ') || 'none'}`);
console.log(`  service prices wrong: ${out.servicePrices.filter((r) => r.ok === false).map((r) => r.option).join(' | ') || 'none'}`);
console.log(`  forbidden flags: ${out.forbidden.map((f) => f.key).join(', ') || 'none'}`);
console.log(`  external refs: ${out.externalReferences.length}`);
console.log(`  same-day-before-10 rule: NOT automated — manual scoring item (see SCORE-SHEET.md)`);
console.log(`Evidence: ${join(qaDir, 'checks.json')}`);
