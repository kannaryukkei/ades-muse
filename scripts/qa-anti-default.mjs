#!/usr/bin/env node
/**
 * qa-anti-default.mjs — ADES-Muse Fase 15 Bagian C, tahap D1 (arah desain).
 *
 * frontend-design (Anthropic, Apache-2.0, komit c82f95bc) as the
 * anti-default veto wired into the direction stage (user decision
 * 12 Des 2026 ~16:45). The veto list is data/anti-default-veto.json
 * (5 clusters + numbered markers + boldness + scattered motion,
 * paraphrased into machine-checkable signals).
 *
 * Verdict logic — read this before changing a status:
 * - V1/V2 are PALETTE clusters. The palette in a built site comes from
 *   the contract, and the contract's palette comes from the brief —
 *   and frontend-design's highest rule is "the brief's own words
 *   always win". So a V1/V2 hit is a DIAGNOSIS recorded as `warn`
 *   with pinnedByBrief: true, never a fail. The duel proved this
 *   tension honestly (D1 §3.1A): the diagnosis is precise (v9 IS
 *   literally cluster 2), the prescription is blocked by the brief.
 *   The operator's job after a V1/V2 warn is to redeem uniqueness
 *   elsewhere (layout, the one bold element) — not to silently
 *   re-deal the palette.
 * - V3 (broadsheet) is a resemblance, not a literal verdict: warn
 *   at >= 2 signals, fail only if all 3 fire.
 * - V4 (identical cards), V5 (template chrome), V6 (numbered
 *   non-sequence), V8 (scattered motion) are BUILD decisions the
 *   brief does not pin: they FAIL when they fire.
 * - V7 (boldness everywhere) is a judgement call the skill leaves to
 *   the agent ("spend boldness in one place" — the skill does not say
 *   which element): warn with the counted bold elements, never fail.
 *
 * The veto list is a 2026 snapshot of AI-generator defaults and WILL
 * go stale (audit §6) — review data/anti-default-veto.json on every
 * ADES release. The two-pass process (plan + uniqueness review in
 * scripts/direction.mjs) outlasts the list.
 *
 * Usage: node scripts/qa-anti-default.mjs <site-dir>
 *   Writes <site>/qa/anti-default.json. Exit 0 when no veto fails,
 *   1 when any check fails.
 */
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadSite, visibleText, allCssRules, parseDeclarations,
  hexDelta, hexHsl, luminance, check, countByStatus, writeReport,
} from './qa-direction-shared.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

const SERIF_DISPLAY = [
  'georgia', 'times', 'serif', 'fraunces', 'playfair', 'cormorant',
  'lora', 'merriweather', 'libre baskerville', 'eb garamond', 'garamond',
];

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function paletteOf(contract) {
  const tokens = contract?.palette?.tokens ?? [];
  const byName = Object.fromEntries(tokens.map((t) => [String(t.name).toLowerCase(), t.hex]));
  const byRole = {};
  const roles = contract?.colorRoles?.roles ?? {};
  for (const [name, role] of Object.entries(roles)) {
    const tok = tokens.find((t) => t.name === name);
    if (tok) byRole[role] = tok.hex;
  }
  return { tokens, byName, byRole };
}

function filledCtaCount(html) {
  // Filled (non-ghost) CTAs: class "cta" without "ghost" on <a>/<button>.
  const re = /<(?:a|button)[^>]*class="([^"]*)"[^>]*>/gi;
  let n = 0;
  let m;
  while ((m = re.exec(html)) !== null) {
    const cls = m[1].split(/\s+/);
    if (cls.includes('cta') && !cls.includes('ghost')) n++;
  }
  return n;
}

/** Groups of >= 3 CARD-LIKE elements with identical inner structure.
 * Card-like = <article>/<blockquote>, or a class naming a card
 * (card/case/quote/testimonial/plan/pricing/tile/panel). Ledger rows,
 * section heads, gallery figures and process steps are NOT cards —
 * the ledger grammar repeats rows by design, and flagging them would
 * turn the veto into a ban on the ledger itself (found live 12 Des:
 * the first version flagged 13× ledger-row as "identical cards"). */
function identicalSiblingGroups(html) {
  const CARD_CLASS = /card|case|quote|testimonial|plan|pricing|tile|panel/i;
  const openRe = /<(article|blockquote|div|li|figure|section)\b[^>]*class="([^"]+)"[^>]*>/gi;
  const counts = new Map();
  let m;
  while ((m = openRe.exec(html)) !== null) {
    const [tag, cls] = [m[1], m[2]];
    if (tag !== 'article' && tag !== 'blockquote' && !CARD_CLASS.test(cls)) continue;
    const key = `${tag}.${cls}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const groups = [];
  for (const [key, count] of counts) {
    if (count < 3) continue;
    const [tag, cls] = key.split('.');
    const inners = extractElements(html, tag, cls);
    const bySig = new Map();
    for (const inner of inners) {
      const sig = [...inner.matchAll(/<([a-z][a-z0-9]*)[^>]*class="([^"]*)"/gi)]
        .map((c) => `${c[1]}.${c[2]}`).join('|');
      if (!sig) continue;
      bySig.set(sig, (bySig.get(sig) ?? 0) + 1);
    }
    for (const [sig, n] of bySig) {
      if (n >= 3) groups.push({ key, count: n, childSig: sig });
    }
  }
  return groups;
}

/** Inner HTML of every <tag class="... cls ...">...</tag>, depth-counted. */
function extractElements(html, tag, cls) {
  const openRe = new RegExp(`<${tag}\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, 'gi');
  const tagRe = new RegExp(`</?${tag}\\b[^>]*>`, 'gi');
  const out = [];
  let m;
  while ((m = openRe.exec(html)) !== null) {
    const start = m.index + m[0].length;
    tagRe.lastIndex = start;
    let depth = 1;
    let t;
    let end = -1;
    while ((t = tagRe.exec(html)) !== null) {
      if (t[0].startsWith('</')) {
        depth--;
        if (depth === 0) { end = t.index; break; }
      } else if (!t[0].endsWith('/>')) {
        depth++;
      }
    }
    if (end !== -1) out.push(html.slice(start, end));
  }
  return out;
}

export function runAntiDefault(siteDir, { vetoPath = join(REPO, 'data', 'anti-default-veto.json') } = {}) {
  const site = loadSite(siteDir);
  const { html, contract } = site;
  const veto = loadJson(vetoPath);
  const rules = allCssRules(site);
  const text = visibleText(html);
  const { byName, byRole } = paletteOf(contract);
  const checks = [];
  const pinnedPalette = (contract?.palette?.tokens ?? []).length > 0;

  // --- V1: cream + serif + terracotta -------------------------------------
  const v1 = [];
  const fieldHex = byName.paper ?? byName.bg ?? null;
  if (fieldHex && hexDelta(fieldHex, '#F4F1EA') <= 12) {
    v1.push(`field ${fieldHex} dalam jarak ${hexDelta(fieldHex, '#F4F1EA')} dari krem default #F4F1EA`);
  }
  const signalHex = byRole.signal ?? byName.orange ?? byName.amber ?? null;
  if (signalHex && hexDelta(signalHex, '#D97757') <= 24) {
    v1.push(`aksen ${signalHex} dalam jarak ${hexDelta(signalHex, '#D97757')} dari terakota default #D97757`);
  }
  const displayFamily = String(contract?.type?.families?.[0] ?? '').toLowerCase();
  if (SERIF_DISPLAY.some((s) => displayFamily.includes(s))) {
    v1.push(`display memakai serif "${contract.type.families[0]}"`);
  }
  // Fase 18 (Pekerja C): V1/V2 adalah DIAGNOSIS, bukan fail, bila palet
  // berasal dari brief/kontrak — sesuai komentar header file ini dan
  // catatan pinnedPaletteNote di bawah ("the brief's own words always
  // win", orchestration.md §3.3) serta verdict deal-time direction.mjs
  // (warn + kompensasi tercatat). Tanpa cap ini, kode (`>=2 ? fail`)
  // bertentangan dengan aturan yang didokumentasikan dan mustahil ada
  // deal D1 yang lolos veto padahal paletnya dipin brief. Cap ini TIDAK
  // menghapus sinyal: checks tetap mencatat semua sinyal + pinnedByBrief,
  // dan orchestration.md §3.4 baris 20 mencatat deviasi (2/3 sinyal
  // cream-serif hadir di v13; kompensasi: sinyal hijau-bukan-terakota +
  // framing editorial, bukan template). Bila palet TIDAK dipin brief,
  // fail >=2 sinyal tetap berlaku.
  const v1Status = v1.length >= 2 ? (pinnedPalette ? 'warn' : 'fail') : v1.length === 1 ? 'warn' : 'pass';
  checks.push(check('V1', 'cream-serif-terracotta', v1Status,
    v1.length ? v1.join('; ') : 'tidak ada sinyal klaster 1',
    { signals: v1, pinnedByBrief: pinnedPalette }));

  // --- V2: near-black + one acid/vermilion accent -------------------------
  const v2 = [];
  const brandHex = byName.ink ?? byName.bg ?? null;
  const brandLum = brandHex ? luminance(brandHex) : null;
  const sigHsl = signalHex ? hexHsl(signalHex) : null;
  const vermilion = sigHsl && sigHsl.s >= 0.7 && sigHsl.h >= 5 && sigHsl.h <= 35;
  const acid = sigHsl && sigHsl.s >= 0.7 && sigHsl.h >= 70 && sigHsl.h <= 160;
  if (brandLum !== null && brandLum <= 0.03) v2.push(`brand ${brandHex} near-black (luminansi ${brandLum.toFixed(4)})`);
  if (vermilion) v2.push(`aksen ${signalHex} vermilion (hue ${sigHsl.h.toFixed(0)}°, saturasi ${sigHsl.s.toFixed(2)})`);
  if (acid) v2.push(`aksen ${signalHex} acid-green (hue ${sigHsl.h.toFixed(0)}°, saturasi ${sigHsl.s.toFixed(2)})`);
  // A palette-cluster hit is a diagnosis, never a fail: the brief pins
  // the palette ("the brief's own words always win").
  checks.push(check('V2', 'near-black-plus-one-acid',
    v2.length >= 2 ? 'warn' : 'pass',
    v2.length >= 2
      ? `${v2.join('; ')} — DIAGNOSIS: palet ini harfiah klaster 2, tapi dipatok brief (pinnedByBrief) — tebus keunikan di layout/elemen berani, bukan ganti palet`
      : v2.length === 1 ? `${v2.join('; ')} (satu sinyal — kemiripan)` : 'tidak ada sinyal klaster 2',
    { signals: v2, pinnedByBrief: pinnedPalette }));

  // --- V3: broadsheet ------------------------------------------------------
  const v3 = [];
  const hairlines = rules.filter((r) => {
    const d = parseDeclarations(r.declarations);
    return Object.entries(d).some(([p, v]) =>
      (p.startsWith('border') && /(^|\s)1px\s+solid/.test(v)));
  });
  if (hairlines.length >= 6) v3.push(`${hairlines.length} aturan hairline (border 1px solid)`);
  const radiusZero = rules.filter((r) => {
    const d = parseDeclarations(r.declarations);
    return d['border-radius'] === '0' || d['border-radius'] === '0px';
  });
  if (radiusZero.length > 0) v3.push(`${radiusZero.length} aturan border-radius: 0`);
  const denseColumns = rules.filter((r) => {
    const d = parseDeclarations(r.declarations);
    return Number(d['column-count'] ?? 0) >= 2;
  });
  if (denseColumns.length > 0) v3.push(`column-count >= 2 (${denseColumns.length} aturan)`);
  checks.push(check('V3', 'broadsheet',
    v3.length >= 3 ? 'fail' : v3.length >= 2 ? 'warn' : 'pass',
    v3.length
      ? `${v3.join('; ')}${v3.length === 1 ? ' — hanya 1 sinyal: kemiripan, bukan vonis (butuh ≥2 untuk warn)' : ''}`
      : 'tidak ada sinyal broadsheet',
    { signals: v3 }));

  // --- V4: SaaS-card kit ---------------------------------------------------
  const v4 = [];
  const identical = identicalSiblingGroups(html);
  if (identical.length > 0) {
    v4.push(`${identical.map((g) => `${g.count}× <${g.key}> identik`).join(', ')}`);
  }
  const radii = new Set();
  for (const r of rules) {
    const d = parseDeclarations(r.declarations);
    if (d['border-radius'] && /card|case|quote|btn|cta|ghost|price|panel/i.test(r.selector)) {
      radii.add(d['border-radius']);
    }
  }
  if (radii.size === 1) v4.push(`satu border-radius (${[...radii][0]}) untuk semua hierarki kartu/tombol`);
  const softShadow = rules.filter((r) => /rgba\(0,0,0,\s*0?\.1\)/.test(parseDeclarations(r.declarations)['box-shadow'] ?? ''));
  if (softShadow.length > 0) v4.push(`shadow lembut sama rgba(0,0,0,.1) di ${softShadow.length} aturan`);
  const gradientWash = rules.filter((r) => /linear-gradient/.test(parseDeclarations(r.declarations).background ?? ''));
  if (gradientWash.length > 0) v4.push(`gradient wash dekoratif di ${gradientWash.length} aturan`);
  checks.push(check('V4', 'saas-card-kit',
    identical.length > 0 ? 'fail' : v4.length >= 2 ? 'warn' : 'pass',
    v4.length
      ? `${v4.join('; ')}${identical.length === 0 && v4.length === 1 ? ' — hanya 1 sinyal: kemiripan, bukan vonis' : ''}`
      : 'tidak ada sinyal SaaS-card kit',
    { signals: v4, identicalGroups: identical }));

  // --- V5: template chrome -------------------------------------------------
  const v5 = [];
  const eyebrowRules = rules.filter((r) => {
    const d = parseDeclarations(r.declarations);
    const ls = parseFloat(String(d['letter-spacing'] ?? '').replace('em', ''));
    return d['text-transform'] === 'uppercase' && !Number.isNaN(ls) && ls >= 0.1;
  });
  if (eyebrowRules.length > 0) {
    v5.push(`eyebrow all-caps tracked-out: ${eyebrowRules.length} selector (${eyebrowRules.slice(0, 4).map((r) => r.selector).join(', ')}${eyebrowRules.length > 4 ? ', …' : ''})`);
  }
  const metaStrings = text.match(/[^·\n]{2,40} · [^·\n]{2,40} · [^·\n]{2,40}/g) ?? [];
  if (metaStrings.length > 0) v5.push(`meta string "A · B · C": ${metaStrings.length}× ("${metaStrings[0].slice(0, 60)}…")`);
  const wordDash = text.match(/[A-Z][A-Z ]{2,} — [a-z]/g) ?? [];
  if (wordDash.length > 0) v5.push(`label "WORD — fragment": ${wordDash.length}× ("${wordDash[0]}")`);
  const nearBlack = [];
  for (const r of rules) {
    const d = parseDeclarations(r.declarations);
    for (const p of ['color', 'background', 'background-color', 'border-color']) {
      const v = d[p] ?? '';
      const hexes = [...v.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0]);
      for (const h of hexes) {
        if (hexDelta(h, '#0B0B0B') <= 8 || hexDelta(h, '#111111') <= 8) nearBlack.push(`${r.selector} ${p}: ${h}`);
      }
    }
  }
  if (nearBlack.length > 0) v5.push(`near-black #0B0B0B/#111 sebagai pengganti hitam: ${nearBlack.slice(0, 3).join('; ')}`);
  const monoLabels = rules.filter((r) => /monospace/.test(parseDeclarations(r.declarations)['font-family'] ?? ''));
  if (monoLabels.length > 0) v5.push(`monospace untuk label: ${monoLabels.length} aturan`);
  const arrowSuffix = (html.match(/→\s*<\/(a|button)>/g) ?? []).length;
  if (arrowSuffix > 0) v5.push(`"→" di akhir teks link/tombol: ${arrowSuffix}×`);
  checks.push(check('V5', 'template-chrome',
    v5.length >= 2 ? 'fail' : v5.length === 1 ? 'warn' : 'pass',
    v5.length ? v5.join('; ') : 'tidak ada sinyal template chrome',
    { signals: v5 }));

  // --- V6: numbered markers on non-sequences -------------------------------
  const v6 = [];
  const headNumerals = [...html.matchAll(/class="[^"]*head-numeral[^"]*"[^>]*>([^<]*)</gi)].map((m) => m[1].trim());
  const stepNums = (html.match(/class="[^"]*pstep-num[^"]*"/gi) ?? []).length;
  if (headNumerals.length > 0) {
    v6.push(`kepala section bernomor (${headNumerals.join(', ')}) padahal section bukan urutan — numeral hanya benar di dalam langkah proses (${stepNums} pstep-num di Cara Kerja dipertahankan)`);
  }
  checks.push(check('V6', 'numbered-non-sequence',
    headNumerals.length > 0 ? 'fail' : 'pass',
    v6.length ? v6.join('; ') : 'tidak ada numeral kepala section',
    { signals: v6, sectionHeadNumerals: headNumerals, trueSequenceNumerals: stepNums }));

  // --- V7: boldness everywhere (judgement — warn, never fail) --------------
  const bold = [];
  // H1 weight: any rule whose selector ends in ".hero h1" (the scaffold
  // also emits ".scaffold-… .hero h1" without a weight — find must not
  // stop at the first match that declares no weight).
  const h1Weights = rules
    .filter((r) => /(^|\s)\.hero\s+h1$/.test(r.selector) || r.selector === '.hero h1')
    .map((r) => parseDeclarations(r.declarations)['font-weight'])
    .filter((w) => w !== undefined);
  if (h1Weights.some((w) => Number(w) >= 900)) bold.push('H1 weight 900 raksasa');
  const filled = filledCtaCount(html);
  if (filled >= 2) bold.push(`${filled} CTA terisi signal`);
  if (headNumerals.length > 0) bold.push(`numeral kepala section raksasa (${headNumerals.length})`);
  if (/class="strip"/.test(html)) bold.push('top strip atas header');
  if (/class="[^"]*demo[^"]*"/.test(html) || /<iframe/.test(html)) bold.push('demo hidup di hero');
  if ((html.match(/ledger-dots/g) ?? []).length >= 10) bold.push(`dotted leaders dominan (${(html.match(/ledger-dots/g) ?? []).length}×)`);
  checks.push(check('V7', 'boldness-everywhere',
    bold.length > 2 ? 'warn' : 'pass',
    bold.length > 2
      ? `boldness dibelanjakan di ${bold.length} tempat (${bold.join('; ')}) — pilih SATU yang dipertahankan (skill tidak berkata yang mana)`
      : bold.length ? `elemen berani: ${bold.join('; ')}` : 'tidak ada elemen berani yang terhitung',
    { signals: bold }));

  // --- V8: scattered motion ------------------------------------------------
  const revealCount = contract?.motion?.revealCount
    ?? (html.match(/class="[^"]*\breveal\b[^"]*"/gi) ?? []).length;
  checks.push(check('V8', 'scattered-motion',
    revealCount > 1 ? 'fail' : 'pass',
    revealCount > 1
      ? `${revealCount} reveal (fade-and-slide di tiap section) — satu momen orkestrasi saja yang diizinkan`
      : `${revealCount} reveal — dalam batas satu momen orkestrasi`,
    { revealCount }));

  const counts = countByStatus(checks);
  const failed = checks.filter((c) => c.status === 'fail');
  return {
    stage: 'D1 anti-default veto (frontend-design)',
    source: 'data/anti-default-veto.json',
    verdict: failed.length === 0 ? 'VETO PASS' : `VETO FAIL ${failed.length}`,
    counts,
    checks,
    pinnedPaletteNote: pinnedPalette
      ? 'Palet berasal dari kontrak (brief) — V1/V2 hanya diagnosis (warn), bukan fail: "the brief\'s own words always win".'
      : 'Tidak ada palet di kontrak — V1/V2 tidak bisa dinilai.',
  };
}

function main(argv) {
  const args = argv.slice(2);
  if (args.length !== 1 || args[0] === '--help' || args[0] === '-h') {
    console.error('Usage: node scripts/qa-anti-default.mjs <site-dir>');
    process.exit(args.length === 1 ? 0 : 2);
  }
  const siteDir = resolve(args[0]);
  let report;
  try {
    report = runAntiDefault(siteDir);
  } catch (e) {
    console.error(`ANTI-DEFAULT FAIL: ${e.message}`);
    process.exit(1);
  }
  const outPath = writeReport(siteDir, 'anti-default.json', report);
  console.log(`${report.verdict} — ${JSON.stringify(report.counts)} -> ${outPath}`);
  for (const c of report.checks) {
    console.log(`  ${c.status.toUpperCase().padEnd(5)} ${c.id} ${c.name}: ${c.detail}`);
  }
  process.exit(report.checks.some((c) => c.status === 'fail') ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv);
}
