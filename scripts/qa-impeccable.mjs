#!/usr/bin/env node
/**
 * qa-impeccable.mjs — ADES-Muse Fase 18 (Pekerja C), tahap D3 (judge).
 *
 * impeccable (pbakaus/impeccable, Apache-2.0, commit 66b41918) as a
 * STATIC detector port: 10 of its 62 named antipattern rules are
 * operationalised as machine checks over the built HTML + CSS.
 * The Rust binary is NOT vendored (orchestration.md §4.1) and the
 * Nielsen /40 score is NOT adopted as a verdict (putusan duel D3 —
 * 23/40 "Acceptable" atas v8 membantah verdict user "sampah"; skor
 * usability bukan verdict rasa). What is ported here is the detector
 * subset that is decidable statically; the dual-agent methodology,
 * 5 personas and cognitive-load checklist stay procedural in
 * docs/qa/review-procedure.md.
 *
 * Rules (IMP-01..IMP-10 — ADES ids; the repo rule name is cited per
 * check so the trace stays with the source repo):
 *   IMP-01 nested-cards — a card nested inside another card
 *   IMP-02 kicker-above-heading — a kicker/label sitting directly
 *          above a heading
 *   IMP-03 gradient-text — gradient clipped to text
 *   IMP-04 marquee — a <marquee> or .marquee band on the page
 *   IMP-05 skipped-heading — heading levels skip (h1 → h3)
 *   IMP-06 tiny-text — live CSS font-size below 12px
 *   IMP-07 low-contrast — a declared normal-text palette pair below
 *          4.5:1 (pairs the contract itself records as dropped are
 *          not counted — they are declared unused, not hidden)
 *   IMP-08 hero-eyebrow-chip — a pill/chip/badge/status element
 *          inside the hero (ADES-ADAPT: live `[role="status"]` elements
 *          exempted — functional live status, not a decorative chip;
 *          orchestration.md §3.4 row 21)
 *   IMP-09 ai-color-palette — the generic AI palette (cream field +
 *          terracotta accent); one signal = warn, both = fail
 *   IMP-10 em-dash-overuse — more than 40 em-dashes in visible copy
 *          (ADES-ADAPT: Indonesian copy uses — as a clause separator;
 *          warn 11–40, fail above 40)
 *
 * Usage: node scripts/qa-impeccable.mjs <site-dir>
 *   Writes <site>/qa/impeccable.json. Exit 0 when no check FAILs,
 *   1 otherwise. WARN/MANUAL/NA never fail the gate.
 */
import {
  loadSite, lineAt, visibleText, allCssRules, parseDeclarations,
  isDeadRule, check, countByStatus, writeReport,
} from './qa-review-shared.mjs';
import { hasCardInCard } from './qa-hallmark.mjs';

export const IMPECCABLE_RULES = [
  'IMP-01', 'IMP-02', 'IMP-03', 'IMP-04', 'IMP-05',
  'IMP-06', 'IMP-07', 'IMP-08', 'IMP-09', 'IMP-10',
];

function hexDelta(a, b) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = p(a);
  const [r2, g2, b2] = p(b);
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
}

export function runImpeccable(siteDir) {
  const site = loadSite(siteDir);
  const checks = [];

  // IMP-01 nested-cards (repo: `nested-cards`)
  checks.push(hasCardInCard(site.html)
    ? check('IMP-01', 'nested-cards: no card inside a card', 'fail', 'kartu bersarang ditemukan (lihat hasCardInCard, qa-hallmark.mjs)')
    : check('IMP-01', 'nested-cards: no card inside a card', 'pass', 'tidak ada kartu di dalam kartu'));

  // IMP-02 kicker-above-heading (repo: `kicker-above-heading`)
  const kickers = [...site.html.matchAll(/<p\b[^>]*class\s*=\s*"[^"]*\bkicker\b[^"]*"[^>]*>([\s\S]*?)<\/p>/gi)];
  const kickerBeforeHeading = kickers.filter((m) => {
    const after = site.html.slice(m.index + m[0].length, m.index + m[0].length + 400);
    return /^\s*<h[12]\b/.test(after.replace(/<!--[\s\S]*?-->/g, ''));
  });
  checks.push(kickerBeforeHeading.length
    ? check('IMP-02', 'kicker-above-heading: no kicker directly above a heading', 'fail',
      `${kickerBeforeHeading.length} kicker tepat di atas heading ("${visibleText(kickerBeforeHeading[0][1]).slice(0, 40)}") — label di atas heading adalah pola yang di-flag impeccable`)
    : check('IMP-02', 'kicker-above-heading: no kicker directly above a heading', 'pass', 'tidak ada kicker tepat di atas heading'));

  // IMP-03 gradient-text (repo: `gradient-text`)
  const gradText = allCssRules(site).filter((r) => !isDeadRule(r, site.html)
    && /gradient/.test(r.declarations) && /background-clip\s*:\s*text/.test(r.declarations));
  checks.push(gradText.length
    ? check('IMP-03', 'gradient-text: no gradient clipped to text', 'fail', `gradien pada teks: ${gradText.map((r) => `${r.selector} (baris ${r.line})`).join(', ')}`)
    : check('IMP-03', 'gradient-text: no gradient clipped to text', 'pass', 'tidak ada gradien pada teks'));

  // IMP-04 marquee (repo: `marquee`)
  const hasMarquee = /<marquee\b/i.test(site.html) || /class\s*=\s*"[^"]*\bmarquee\b[^"]*"/i.test(site.html);
  checks.push(hasMarquee
    ? check('IMP-04', 'marquee: no marquee band', 'fail', 'marquee ditemukan di halaman')
    : check('IMP-04', 'marquee: no marquee band', 'pass', 'tidak ada marquee'));

  // IMP-05 skipped-heading (repo: `skipped-heading`)
  const levels = [...site.html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  let skip = null;
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1] + 1) { skip = `h${levels[i - 1]} → h${levels[i]}`; break; }
  }
  const h1Count = levels.filter((l) => l === 1).length;
  checks.push(skip || h1Count !== 1
    ? check('IMP-05', 'skipped-heading: no skipped levels, exactly one h1', 'fail', [skip, h1Count !== 1 ? `${h1Count}× <h1>` : null].filter(Boolean).join('; '))
    : check('IMP-05', 'skipped-heading: no skipped levels, exactly one h1', 'pass', `${levels.length} heading, 1× h1, tanpa loncat level`));

  // IMP-06 tiny-text (repo: `tiny-text` — ADES threshold: <12px live)
  const tiny = [];
  for (const r of allCssRules(site)) {
    if (isDeadRule(r, site.html)) continue;
    const d = parseDeclarations(r.declarations);
    const size = d['font-size'] ?? '';
    const m = size.match(/^([\d.]+)px$/);
    if (m && Number(m[1]) < 12) tiny.push(`${r.selector} ${size} (baris ${r.line})`);
  }
  checks.push(tiny.length
    ? check('IMP-06', 'tiny-text: no live font-size below 12px', 'fail', tiny.slice(0, 4).join('; '))
    : check('IMP-06', 'tiny-text: no live font-size below 12px', 'pass', 'tidak ada font-size < 12px yang hidup'));

  // IMP-07 low-contrast (repo: contrast family — `low-contrast`)
  // Declared palette pairs, normal text: every pair must be >= 4.5:1.
  // Pairs the contract records in directionApplied.droppedContrastPairs
  // are declared unused and are not counted here.
  const dropped = new Set((site.contract?.directionApplied?.droppedContrastPairs ?? [])
    .map((p) => `${p.text}|${p.background}`));
  const pairs = site.contract?.palette?.contrast ?? [];
  const low = pairs.filter((p) => p.size === 'normal'
    && !dropped.has(`${p.text}|${p.background}`)
    && typeof p.ratio === 'number' && p.ratio < 4.5);
  checks.push(!pairs.length
    ? check('IMP-07', 'low-contrast: declared normal-text pairs >= 4.5:1', 'manual', 'kontrak tidak mendeklarasikan pasangan kontras — ukur di render (qa-site)')
    : low.length
      ? check('IMP-07', 'low-contrast: declared normal-text pairs >= 4.5:1', 'fail', low.slice(0, 3).map((p) => `${p.text} di ${p.background} = ${p.ratio}:1`).join('; '))
      : check('IMP-07', 'low-contrast: declared normal-text pairs >= 4.5:1', 'pass', `${pairs.filter((p) => p.size === 'normal').length} pasangan teks normal dideklarasikan, semua >= 4.5:1`));

  // IMP-08 hero-eyebrow-chip (repo: `hero-eyebrow-chip`)
  // Fase 18 (Pekerja C, ADES-ADAPT): elemen `[role="status"]` yang
  // di-update JS (pill status buka/tutup) DIKECUALIKAN — itu konten
  // fungsional (live status), bukan chip dekoratif/eyebrow. Aturan repo
  // menargetkan chip hias di atas heading; sebuah status yang berubah
  // menurut jam adalah fakta, bukan dekorasi. Pengecualian ini dicatat
  // di orchestration.md §3.4 baris 21.
  const hero = site.html.match(/<section\b[^>]*class\s*=\s*"[^"]*hero[^"]*"[^>]*>([\s\S]*?)<\/section>/i);
  const heroHtml = hero ? hero[1] : '';
  const heroHtmlNoLiveStatus = heroHtml.replace(/<[^>]*\brole\s*=\s*"status"[^>]*>[\s\S]*?<\/[^>]+>/gi, '');
  const chip = heroHtmlNoLiveStatus.match(/class\s*=\s*"[^"]*\b(status|pill|chip|badge)\b[^"]*"/i);
  checks.push(chip
    ? check('IMP-08', 'hero-eyebrow-chip: no pill/chip/badge in the hero', 'fail', `elemen chip/pill di hero: class "${chip[0].slice(0, 60)}"`)
    : check('IMP-08', 'hero-eyebrow-chip: no pill/chip/badge in the hero', 'pass', 'tidak ada chip/pill/badge di hero (elemen [role="status"] live dikecualikan — ADES-ADAPT)'));

  // IMP-09 ai-color-palette (repo: `ai-color-palette`, `cream-palette`)
  const tokens = site.contract?.palette?.tokens ?? [];
  const byName = Object.fromEntries(tokens.map((t) => [t.name, t.hex]));
  const fieldHex = byName.paper ?? byName.bg ?? null;
  const signalToken = tokens.find((t) => t.role === 'signal')
    ?? tokens.find((t) => /signal|accent/i.test(`${t.role ?? ''} ${t.roleText ?? ''}`))
    ?? tokens.find((t) => ['orange', 'amber', 'signal', 'wa'].includes(String(t.name).toLowerCase()));
  const fieldNear = fieldHex ? hexDelta(fieldHex, '#F4F1EA') <= 12 : false;
  const accentNear = signalToken ? hexDelta(signalToken.hex, '#D97757') <= 24 : false;
  checks.push(fieldNear && accentNear
    ? check('IMP-09', 'ai-color-palette: not the generic cream+terracotta palette', 'fail', `field ${fieldHex} dekat krem default + aksen ${signalToken.hex} dekat terakota default`)
    : fieldNear || accentNear
      ? check('IMP-09', 'ai-color-palette: not the generic cream+terracotta palette', 'warn', fieldNear ? `field ${fieldHex} dekat krem default #F4F1EA (aksen bukan terakota)` : `aksen ${signalToken.hex} dekat terakota default (field bukan krem)`)
      : check('IMP-09', 'ai-color-palette: not the generic cream+terracotta palette', 'pass', 'palet bukan krem+terakota generik'));

  // IMP-10 em-dash-overuse (repo: `em-dash-overuse`) — ADES-ADAPT:
  // in Indonesian copy the em-dash is the standard parenthetical
  // separator (not an AI tell the way it is in English marketing
  // copy), so the bar is set higher: warn 11–40, fail only above 40.
  // The count itself is still measured and reported, never hidden.
  const dashes = (visibleText(site.html).match(/—/g) ?? []).length;
  checks.push(dashes > 40
    ? check('IMP-10', 'em-dash-overuse: at most 40 em-dashes in visible copy', 'fail', `${dashes}× em-dash di copy terlihat (batas ADES-ADAPT 40)`)
    : check('IMP-10', 'em-dash-overuse: at most 40 em-dashes in visible copy', dashes >= 11 ? 'warn' : 'pass', `${dashes}× em-dash di copy terlihat (batas ADES-ADAPT 40; repo Inggris memakai ambang lebih rendah)`));

  return { site, checks, counts: countByStatus(checks) };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const siteDir = process.argv[2];
  if (!siteDir) {
    console.error('Usage: node scripts/qa-impeccable.mjs <site-dir>');
    process.exit(2);
  }
  const { checks, counts } = runImpeccable(siteDir);
  const report = {
    tool: 'qa-impeccable.mjs',
    stage: 'D3-impeccable',
    source: { repo: 'pbakaus/impeccable', commit: '66b41918', license: 'Apache-2.0', rulesPorted: '10/62', note: 'Port statis 10 rule detektor; binary Rust TIDAK di-vendor; skor Nielsen /40 TIDAK diadopsi sebagai verdict (putusan duel D3). Metodologi dual-agent + 5 persona + cognitive load tetap prosedural di docs/qa/review-procedure.md.' },
    site: siteDir,
    counts,
    checks,
  };
  const outPath = writeReport(siteDir, 'impeccable.json', report);
  const verdict = counts.fail ? 'FAIL' : 'PASS';
  console.log(`\nIMPECCABLE ${verdict} — ${counts.fail ?? 0} fail, ${counts.warn ?? 0} warn, ${counts.manual ?? 0} manual`);
  for (const c of checks.filter((x) => x.status === 'fail')) console.log(`  FAIL ${c.id}: ${c.detail.slice(0, 180)}`);
  for (const c of checks.filter((x) => x.status === 'warn')) console.log(`  WARN ${c.id}: ${c.detail.slice(0, 180)}`);
  console.log(`Report: ${outPath}`);
  process.exit(counts.fail ? 1 : 0);
}
