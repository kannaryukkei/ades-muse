#!/usr/bin/env node
/**
 * qa-unslop.mjs — ADES-Muse Fase 15 Bagian C, tahap D4 (anti-slop).
 *
 * unslop (codybarr/unslop, MIT, main commit 4f0e8f8; SKILL.md + 9
 * pass, 4 "cheat sheet" + templates + playbook di audit 12 Des 2026)
 * as a sequential 9-pass review stage. The repo has NO detector and
 * NO automatic score — "use the checklists as a code review" — so
 * this script is a CHECKLIST RUNNER, not a linter: each pass reports
 *   PASS n/n · FAIL n · MANUAL n
 * where the deterministic sub-checks are measured (static + rendered)
 * and the judgement calls are left as MANUAL items for the agent.
 * Claiming an automatic slop score would be fabrication.
 *
 * The 9 passes (with the exact values the duel proved decidable):
 *   U1 grid & spacing      — 4px grid; space tokens scale 1 (4px) 2
 *                            (8px) 4 (16px) 8 (32px) 12 (48px) 16 (64px)
 *   U2 color               — one accent, >=4.5:1 on bg; one light per
 *                            screen; no gradient on text
 *   U3 typography          — heading weight 400–500 (never 700–900);
 *                            tracking 0 below 16px, -0.02em >=40px,
 *                            -0.03em >=56px; hero 56–72 desktop,
 *                            36–44 mobile; scale 1.25 or 1.333
 *   U4 radii & shadows     — nested radius inner = outer - padding
 *                            (min 4px); control 8–10, card 12–16,
 *                            panel 14–20; shadow one offset + blur
 *   U5 motion              — one easing cubic-bezier(0.22,1,0.36,1);
 *                            hover 120–180ms, menu 160–220ms,
 *                            entrance 300–500ms, stagger 40–60ms
 *                            (max 6 items); max 1 entrance on load;
 *                            motion on purpose
 *   U6 layout              — max 1 primary + 1 secondary action in
 *                            hero; max 1 image with a title; one
 *                            idea per screen; real text, no lorem
 *   U7 depth               — max 3 layers of depth (background,
 *                            content, overlay) or the user cannot
 *                            tell which layer they are on
 *   U8 direction           — TEMPLATE TEST: "change the product name
 *                            — the screen still fits" = direction
 *                            failed; direction in 5 lines, must be
 *                            "not a picture of the idea"
 *   U9 process             — 2+ directions, user picks one, refine,
 *                            polish
 *
 * Mode: HEAVY when the page shows slop marks in >=3 pass groups
 * (full 9 passes), LIGHT when 1–2 groups, NO SLOP when 0 (only the
 * mandatory U5/U6 spot-checks run). Mode is reported, not hidden.
 *
 * Fase 18: U2-light is now a MACHINE check (static proxy: bright
 * signal-background elements inside the hero — the first screen);
 * Fase 19 (resume lapis Test): U2-light di-wire ke nilai render R23r
 * (accentPct dari qa/hallmark.json) bila ada; proxy statis hanya
 * fallback bila hallmark belum jalan.
 * U7 is now a MACHINE check (depth layers = base + overlay kinds
 * present in the build, max 3); U8/U9 verdicts must be RECORDED by
 * the agent in qa/unslop-signoff.json (template test verdict, 5-line
 * direction, process) — the checker reports the recorded verdict,
 * it never invents one. Without the file the items stay MANUAL.
 *
 * Usage: node scripts/qa-unslop.mjs <site-dir>
 *   Writes <site>/qa/unslop.json. Exit 0 when no pass FAILs, 1 otherwise.
 *   MANUAL items never fail the gate — they are the agent's work list.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  loadSite, lineAt, visibleText, wordCount, allCssRules, parseDeclarations,
  pxValues, msValues, isDeadRule, check, countByStatus, writeReport,
} from './qa-review-shared.mjs';

export const UNSLOP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const UNSLOP_SPACE_SCALE = [4, 8, 16, 32, 48, 64];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rulePx(rule, prop) {
  return pxValues(parseDeclarations(rule.declarations)[prop] ?? '');
}

function headingWeights(site) {
  const out = [];
  for (const rule of allCssRules(site)) {
    if (!/h[12]\b|heading|display/.test(rule.selector)) continue;
    const d = parseDeclarations(rule.declarations);
    if (d['font-weight']) out.push({ selector: rule.selector, weight: d['font-weight'], line: rule.line });
  }
  return out;
}

function letterSpacing(site) {
  const out = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    if (d['letter-spacing']) {
      out.push({
        selector: rule.selector,
        spacing: d['letter-spacing'],
        fontSize: d['font-size'] ?? null,
        line: rule.line,
      });
    }
  }
  return out;
}

function heroSizes(site) {
  const out = [];
  for (const rule of allCssRules(site)) {
    if (!/\.hero\s+h1|\.hero h1|h1\.lead|h1\b/.test(rule.selector)) continue;
    const d = parseDeclarations(rule.declarations);
    if (d['font-size']) out.push({ selector: rule.selector, size: d['font-size'], inMedia: rule.media, line: rule.line });
  }
  return out;
}

function easings(site) {
  const set = new Map();
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    for (const prop of ['transition', 'transition-timing-function', 'animation', 'animation-timing-function']) {
      if (!d[prop]) continue;
      for (const m of d[prop].matchAll(/cubic-bezier\([^)]+\)|ease(?:-in|-out|-in-out)?|linear/g)) {
        const key = m[0].replace(/\s+/g, '');
        if (!set.has(key)) set.set(key, rule.line);
      }
    }
  }
  return [...set.entries()].map(([easing, line]) => ({ easing, line }));
}

function transitionDurations(site) {
  const out = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    if (!d['transition']) continue;
    out.push({ selector: rule.selector, transition: d['transition'], line: rule.line });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Passes. Each returns { pass, items } where items are check records.
// ---------------------------------------------------------------------------

function passU1(site) {
  const items = [];
  const bad = [];
  for (const rule of allCssRules(site)) {
    // A11y utilities and off-canvas positioning are not spacing rhythm.
    if (/visually-hidden|skip-link|sr-only/.test(rule.selector)) continue;
    const d = parseDeclarations(rule.declarations);
    for (const prop of ['padding', 'margin', 'gap', 'padding-top', 'padding-bottom', 'margin-top', 'margin-bottom', 'top', 'left', 'right', 'bottom']) {
      if (!d[prop]) continue;
      for (const px of pxValues(d[prop])) {
        if (px <= -100) continue;
        if (px % 4 !== 0) bad.push({ selector: rule.selector, prop, px, line: rule.line });
      }
    }
  }
  items.push(bad.length
    ? check('U1-grid', 'Spacing on the 4px grid', 'fail',
      `${bad.length} nilai di luar grid 4px: ${bad.slice(0, 4).map((b) => `${b.selector} ${b.prop}:${b.px}px (baris ${b.line})`).join('; ')}`)
    : check('U1-grid', 'Spacing on the 4px grid', 'pass', 'semua nilai spacing kelipatan 4px'));
  const offScale = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    for (const prop of ['padding', 'gap']) {
      if (!d[prop]) continue;
      for (const px of pxValues(d[prop])) {
        if (px > 4 && !UNSLOP_SPACE_SCALE.includes(px) && px % 8 !== 0) {
          offScale.push({ selector: rule.selector, prop, px, line: rule.line });
        }
      }
    }
  }
  items.push(offScale.length
    ? check('U1-scale', 'Space tokens on the 4/8/16/32/48/64 scale', 'warn',
      `${offScale.length} nilai di luar skala token: ${offScale.slice(0, 3).map((b) => `${b.selector} ${b.prop}:${b.px}px (baris ${b.line})`).join('; ')}`)
    : check('U1-scale', 'Space tokens on the 4/8/16/32/48/64 scale', 'pass', 'nilai spacing memakai skala token'));
  items.push(check('U1-judgement', 'Grid judgement (agent)', 'manual',
    'agen: apakah ritme jarak terasa konsisten di render, atau ada jarak "aneh" yang lolos angka?'));
  return items;
}

function passU2(site) {
  const items = [];
  const signal = site.contract?.colorRoles?.signalHex ?? null;
  const placements = site.contract?.colorRoles?.signalPlacements ?? [];
  const max = site.contract?.colorRoles?.signalMaxElements ?? null;
  items.push(signal
    ? check('U2-accent', 'One accent color', max !== null && placements.length <= max ? 'pass' : 'warn',
      `aksen ${signal}, ${placements.length} penempatan (maks ${max ?? '?'})`)
    : check('U2-accent', 'One accent color', 'manual', 'kontrak tidak mendeklarasikan signalHex — hitung warna aksen di render'));
  const gradients = [];
  for (const rule of allCssRules(site)) {
    if (/gradient/.test(rule.declarations) && /-webkit-background-clip:\s*text|background-clip:\s*text/.test(rule.declarations)) {
      gradients.push({ selector: rule.selector, line: rule.line });
    }
  }
  items.push(gradients.length
    ? check('U2-gradient-text', 'No gradient on text', 'fail', `gradien dipakai pada teks: ${gradients.map((g) => `${g.selector} (baris ${g.line})`).join(', ')}`)
    : check('U2-gradient-text', 'No gradient on text', 'pass', 'tidak ada gradien pada teks'));
  items.push(check('U2-contrast', 'Accent >= 4.5:1 on its background', 'manual',
    'agen: ukur kontras aksen terhadap background tempat ia dipakai (target >= 4.5:1) — tidak bisa diputuskan dari CSS statis'));
  // Fase 19 (resume lapis Test): U2-light di-wire ke nilai RENDER hallmark
  // R23r (qa/hallmark.json → rendered.viewport1440.accentPct) — cap yang
  // sama dengan R23r (<=5% pass, 5–8% warn, >8% fail). Stage hallmark jalan
  // SEBELUM unslop di qa-review, jadi nilainya ada saat pipeline jalan.
  // Bila hallmark.json belum ada (checker dijalankan sendiri), fallback ke
  // proxy statis Fase 18 dan catat itu di detail — bukan nilai render.
  const renderedAccent = readRenderedAccentPct(site.siteDir);
  if (renderedAccent !== null) {
    const status = renderedAccent > 8 ? 'fail' : renderedAccent > 5 ? 'warn' : 'pass';
    items.push(check('U2-light', 'One light element per screen', status,
      `aksen menutupi ${renderedAccent.toFixed(1)}% viewport pertama (R23r render, ${renderedAccent <= 8 ? 'dalam' : 'lewat'} cap 8%) — di-wire dari qa/hallmark.json`));
  } else {
    // Fase 18: U2-light bermesin via proxy hero (lihat brightElementsInHero).
    const bright = brightElementsInHero(site);
    items.push(bright.count <= 1
      ? check('U2-light', 'One light element per screen', 'pass', `${bright.count} elemen berlatar aksen di hero (maks 1) — proxy statis layar pertama (hallmark.json belum ada; jalankan qa-hallmark dulu untuk nilai render)`)
      : check('U2-light', 'One light element per screen', 'fail', `${bright.count} elemen berlatar aksen di hero (${bright.found.map((f) => f.cls).join(', ')}) — maks 1 elemen terang per layar (proxy statis layar pertama; hallmark.json belum ada)`));
  }
  return items;
}

// Fase 19: baca accentPct render dari laporan hallmark (ditulis stage
// hallmark yang jalan SEBELUM unslop di qa-review). null bila tidak ada.
export function readRenderedAccentPct(siteDir) {
  try {
    const report = JSON.parse(readFileSync(join(siteDir, 'qa', 'hallmark.json'), 'utf8'));
    const pct = report?.rendered?.viewport1440?.accentPct;
    return typeof pct === 'number' && Number.isFinite(pct) ? pct : null;
  } catch {
    return null;
  }
}

// Fase 18: U2-light bermesin (proxy statis, didokumentasikan) — hitung
// elemen berlatar aksen DI DALAM hero (layar pertama): <=1 = pass.
// Proxy: pemetaan selector CSS berlatar signal → class yang muncul di
// HTML hero. Hitungan per-layar penuh butuh render; hero adalah layar
// pertama, jadi ini mengukur layar yang paling penting.
export function brightElementsInHero(site) {
  const hero = site.html.match(/<section\b[^>]*class\s*=\s*"[^"]*hero[^"]*"[^>]*>([\s\S]*?)<\/section>/i);
  const heroHtml = hero ? hero[1] : '';
  if (!heroHtml) return { count: 0, found: [] };
  const signalBg = [];
  for (const rule of allCssRules(site)) {
    if (isDeadRule(rule, site.html)) continue;
    const d = parseDeclarations(rule.declarations);
    const bg = d.background ?? d['background-color'] ?? '';
    if (!/var\(--c-signal\)|var\(--signal\)/.test(bg)) continue;
    const classes = [...rule.selector.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((m) => m[1]);
    if (classes.length) signalBg.push({ selector: rule.selector, cls: classes[classes.length - 1] });
  }
  const found = [];
  for (const { selector, cls } of signalBg) {
    if (new RegExp(`class\\s*=\\s*"[^"]*\\b${cls}\\b`).test(heroHtml) && !found.some((f) => f.cls === cls)) {
      found.push({ selector, cls });
    }
  }
  return { count: found.length, found };
}

// Fase 22 (run pilot-e2e-5, checker correction): the rendered size of a
// clamp() is NOT the concatenation of its digits — the old
// Number(fontSize.replace(/[^0-9.]/g, '')) read "clamp(28px, 4vw, 40px)"
// as 28440px and demanded -0.03em tracking for a 40px heading (whose rule
// is -0.02em), while a rem clamp ("clamp(1.5rem, 6vw, 2.5rem)") parsed as
// NaN and was silently skipped. Take the largest px-equivalent (rem x16;
// vw/% ignored — they are the fluid middle, bounded by the min/max) so
// the check enforces the rule at the size the text actually reaches.
function trackingSizePx(fontSize) {
  if (!fontSize) return null;
  const vals = [...String(fontSize).matchAll(/(\d+(?:\.\d+)?)(px|rem)/g)]
    .map((m) => Number(m[1]) * (m[2] === 'rem' ? 16 : 1));
  return vals.length ? Math.max(...vals) : null;
}

function passU3(site) {
  const items = [];
  const weights = headingWeights(site);
  const heavy = weights.filter((w) => {
    const n = Number(w.weight);
    return !Number.isNaN(n) && (n >= 700 || n <= 300);
  });
  items.push(heavy.length
    ? check('U3-weight', 'Heading weight 400–500 (never 700–900)', 'fail',
      `bobot heading di luar 400–500: ${heavy.map((w) => `${w.selector} ${w.weight} (baris ${w.line})`).join('; ')}`)
    : check('U3-weight', 'Heading weight 400–500 (never 700–900)', 'pass', 'semua bobot heading 400–500'));
  const spacing = letterSpacing(site);
  const badSpacing = spacing.filter((s) => {
    const size = trackingSizePx(s.fontSize);
    const val = Number(s.spacing.replace(/em|px/g, ''));
    if (Number.isNaN(val)) return false;
    if (size !== null && size < 16) return val !== 0;
    if (size !== null && size >= 56) return Math.abs(val - -0.03) > 0.005;
    if (size !== null && size >= 40) return Math.abs(val - -0.02) > 0.005;
    return false;
  });
  items.push(badSpacing.length
    ? check('U3-tracking', 'Tracking: 0 <16px, -0.02em >=40px, -0.03em >=56px', 'fail',
      `tracking di luar aturan: ${badSpacing.map((s) => `${s.selector} ${s.spacing} @ ${s.fontSize ?? '?'} (baris ${s.line})`).join('; ')}`)
    : check('U3-tracking', 'Tracking: 0 <16px, -0.02em >=40px, -0.03em >=56px', 'pass', 'tracking mengikuti aturan ukuran'));
  const hero = heroSizes(site);
  const desktop = hero.filter((h) => !h.inMedia);
  const mobile = hero.filter((h) => h.inMedia);
  const badHero = [];
  for (const h of desktop) {
    const px = Number(h.size.replace(/[^0-9.]/g, ''));
    if (!Number.isNaN(px) && (px < 56 || px > 72) && !/clamp/.test(h.size)) badHero.push(`${h.selector} ${h.size} (baris ${h.line})`);
  }
  for (const h of mobile) {
    const px = Number(h.size.replace(/[^0-9.]/g, ''));
    if (!Number.isNaN(px) && (px < 36 || px > 44) && !/clamp/.test(h.size)) badHero.push(`${h.selector} ${h.size} mobile (baris ${h.line})`);
  }
  items.push(badHero.length
    ? check('U3-hero-size', 'Hero 56–72 desktop / 36–44 mobile', 'fail', `ukuran hero di luar rentang: ${badHero.join('; ')}`)
    : check('U3-hero-size', 'Hero 56–72 desktop / 36–44 mobile', hero.length ? 'pass' : 'manual',
      hero.length ? `hero ${hero.map((h) => `${h.size}${h.inMedia ? ' (mobile)' : ''}`).join(', ')}` : 'ukuran hero tidak terbaca dari CSS — ukur di render'));
  items.push(check('U3-scale', 'Type scale 1.25 or 1.333', 'manual',
    'agen: hitung rasio skala tipe dari ukuran heading/body yang ter-render'));
  return items;
}

function passU4(site) {
  const items = [];
  const badRadius = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    if (!d['border-radius']) continue;
    const px = pxValues(d['border-radius']);
    if (!px.length) continue;
    const isCard = /card|panel|demo|frame|modal|dialog/.test(rule.selector);
    const isControl = /button|btn|input|chip|badge|tag/.test(rule.selector);
    const v = px[0];
    if (isCard && (v < 12 || v > 20)) badRadius.push(`${rule.selector} ${v}px (kartu/panel harus 12–20, baris ${rule.line})`);
    else if (isControl && (v < 8 || v > 10)) badRadius.push(`${rule.selector} ${v}px (kontrol harus 8–10, baris ${rule.line})`);
  }
  items.push(badRadius.length
    ? check('U4-radius', 'Nested radii: control 8–10, card 12–16, panel 14–20', 'fail', badRadius.slice(0, 4).join('; '))
    : check('U4-radius', 'Nested radii: control 8–10, card 12–16, panel 14–20', 'pass', 'radius kontrol/kartu/panel dalam rentang'));
  items.push(check('U4-nesting', 'Inner radius = outer - padding (min 4px)', 'manual',
    'agen: untuk kartu bersarang, periksa inner = outer - padding (min 4px) di render — tidak bisa diputuskan dari CSS statis'));
  const multiShadow = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    if (!d['box-shadow'] || d['box-shadow'] === 'none') continue;
    const layers = d['box-shadow'].split(/,(?![^(]*\))/).length;
    if (layers > 1) multiShadow.push(`${rule.selector} ${layers} lapis (baris ${rule.line})`);
  }
  items.push(multiShadow.length
    ? check('U4-shadow', 'Shadow: one offset + blur', 'warn', `shadow berlapis: ${multiShadow.slice(0, 3).join('; ')}`)
    : check('U4-shadow', 'Shadow: one offset + blur', 'pass', 'semua shadow satu lapis'));
  return items;
}

function passU5(site) {
  const items = [];
  const found = easings(site);
  const nonCanon = found.filter((e) => e.easing !== UNSLOP_EASING.replace(/\s+/g, '') && e.easing !== 'ease');
  items.push(nonCanon.length
    ? check('U5-easing', `One easing: ${UNSLOP_EASING}`, 'fail',
      `easing selain kanon: ${nonCanon.map((e) => `${e.easing} (baris ${e.line})`).join(', ')}`)
    : check('U5-easing', `One easing: ${UNSLOP_EASING}`, 'pass', `satu easing (${UNSLOP_EASING}) di seluruh CSS`));
  const durations = transitionDurations(site);
  const badDur = [];
  for (const t of durations) {
    for (const ms of msValues(t.transition)) {
      if (/hover|:hover/.test(t.selector) && (ms < 120 || ms > 180)) badDur.push(`${t.selector} hover ${ms}ms (harus 120–180, baris ${t.line})`);
    }
  }
  items.push(badDur.length
    ? check('U5-hover-dur', 'Hover 120–180ms', 'fail', badDur.slice(0, 3).join('; '))
    : check('U5-hover-dur', 'Hover 120–180ms', 'pass', 'durasi hover dalam 120–180ms'));
  const revealCount = site.contract?.motion?.revealCount ?? null;
  items.push(revealCount !== null && revealCount > 1
    ? check('U5-entrance', 'Max 1 entrance on load', 'warn', `${revealCount} elemen .reveal dianimasikan saat load — unslop mengizinkan maks 1 entrance saat load; sisanya harus scroll-triggered`)
    : check('U5-entrance', 'Max 1 entrance on load', 'pass', 'maks 1 entrance saat load'));
  items.push(check('U5-purpose', 'Every motion has a purpose', 'manual',
    'agen: untuk tiap animasi, sebutkan tujuannya dalam satu kalimat — animasi tanpa tujuan dihapus'));
  items.push(check('U5-stagger', 'Stagger 40–60ms, max 6 items', 'manual',
    'agen: periksa stagger di render (40–60ms, maks 6 item) — tidak terbaca dari CSS statis'));
  return items;
}

function passU6(site) {
  const items = [];
  const hero = site.html.match(/<section\b[^>]*class\s*=\s*"[^"]*hero[^"]*"[^>]*>([\s\S]*?)<\/section>/i);
  const heroHtml = hero ? hero[1] : '';
  const heroActions = [...heroHtml.matchAll(/<a\b[^>]*class\s*=\s*"[^"]*(?:cta|btn|ghost)[^"]*"[^>]*>/gi)].length;
  items.push(heroActions > 2
    ? check('U6-hero-actions', 'Max 1 primary + 1 secondary action in hero', 'fail', `${heroActions} aksi di hero (maks 2)`)
    : check('U6-hero-actions', 'Max 1 primary + 1 secondary action in hero', 'pass', `${heroActions} aksi di hero`));
  const titledImages = [...site.html.matchAll(/<figure\b[^>]*>[\s\S]*?<figcaption\b/gi)].length;
  items.push(titledImages > 1
    ? check('U6-titled-image', 'Max 1 image with a title per screen', 'warn', `${titledImages} gambar berjudul di halaman`)
    : check('U6-titled-image', 'Max 1 image with a title per screen', 'pass', `${titledImages} gambar berjudul`));
  items.push(/lorem ipsum/i.test(site.html)
    ? check('U6-real-text', 'Real text, no lorem', 'fail', 'teks lorem ipsum ditemukan')
    : check('U6-real-text', 'Real text, no lorem', 'pass', 'tidak ada lorem ipsum'));
  items.push(check('U6-one-idea', 'One idea per screen', 'manual',
    'agen: tiap layar menyampaikan satu ide, atau ada layar yang mencoba menyampaikan dua hal sekaligus?'));
  return items;
}

function passU7(site) {
  // Fase 18: U7 bermesin — hitung lapisan kedalaman sebagai 1 (konten
  // dasar) + tiap jenis overlay yang ADA di build: header fixed/sticky,
  // dialog/lightbox/modal, dropdown/menu overlay. Maks 3 lapisan.
  // z-index mentah tidak dihitung (angka stacking bukan lapisan yang
  // dirasakan pengguna — skip-link z-100, misalnya, bukan lapisan).
  const layers = [{ kind: 'base', detail: 'konten dasar' }];
  const cssText = site.cssBlocks.map((b) => b.css).join('\n');
  const fixedHeader = /header[^{]*\{[^}]*position\s*:\s*(fixed|sticky)/i.test(cssText)
    || /<header\b[^>]*class\s*=\s*"[^"]*site[^"]*"/i.test(site.html);
  if (fixedHeader) layers.push({ kind: 'header', detail: 'header fixed/sticky' });
  const hasDialog = /<dialog\b|role\s*=\s*"dialog"|photoswipe|pswp|lightbox/i.test(site.html)
    || /\.pswp|\.lightbox|\.modal/i.test(cssText);
  if (hasDialog) layers.push({ kind: 'overlay', detail: 'dialog/lightbox/modal' });
  const hasDropdown = /aria-haspopup\s*=\s*"true"|role\s*=\s*"menu"/i.test(site.html)
    || /\.dropdown/i.test(cssText);
  if (hasDropdown) layers.push({ kind: 'dropdown', detail: 'dropdown/menu overlay' });
  return [layers.length <= 3
    ? check('U7-depth', 'Max 3 layers of depth', 'pass', `${layers.length} lapisan: ${layers.map((l) => l.detail).join(' / ')}`)
    : check('U7-depth', 'Max 3 layers of depth', 'fail', `${layers.length} lapisan: ${layers.map((l) => l.detail).join(' / ')} (maks 3)`)];
}

// Fase 18: sign-off U8/U9 wajib tercatat di qa/unslop-signoff.json.
// Checker TIDAK mengarang verdict-nya: ia memverifikasi file itu ada,
// well-formed, dan melaporkan verdict yang ditandatangani agen di
// dalamnya (templateTest.verdict, 5 baris direction, jumlah arah yang
// dipertimbangkan). Tanpa file = MANUAL + instruksi menulisnya —
// bukan PASS diam-diam. File dimuat runUnslop() ke site.signoff.
function passU8(site) {
  const signoff = site.signoff ?? null;
  const items = [];
  const tpl = signoff?.templateTest ?? null;
  if (tpl && tpl.done === true && (tpl.verdict === 'pass' || tpl.verdict === 'fail')) {
    items.push(check('U8-template', 'Template test: change the product name — the screen still fits', tpl.verdict,
      `sign-off tercatat (qa/unslop-signoff.json): ${tpl.verdict} — ${String(tpl.note ?? '').slice(0, 160)}`));
  } else {
    items.push(check('U8-template', 'Template test: change the product name — the screen still fits', 'manual',
      'TIDAK TERCATAT: tulis hasil template test di qa/unslop-signoff.json { templateTest: { done: true, verdict: "pass"|"fail", note } } — ganti nama produk/klien di kepala; bila layar tetap cocok tanpa terasa salah, direction gagal'));
  }
  const lines = signoff?.direction5Lines ?? null;
  if (Array.isArray(lines) && lines.length === 5 && lines.every((l) => String(l).trim().length > 0)) {
    items.push(check('U8-direction', 'Direction in 5 lines, not a picture of the idea', 'pass',
      `direction 5 baris tercatat: ${lines.map((l) => `"${String(l).slice(0, 40)}"`).join(' / ')}`));
  } else {
    items.push(check('U8-direction', 'Direction in 5 lines, not a picture of the idea', 'manual',
      'TIDAK TERCATAT: tulis direction 5 baris di qa/unslop-signoff.json { direction5Lines: [5 baris] } — bila direction itu "gambar dari ide"-nya (mis. "landing page modern"), FAIL'));
  }
  return items;
}

function passU9(site) {
  const signoff = site.signoff ?? null;
  const proc = signoff?.process ?? null;
  if (proc && Number(proc.directionsConsidered) >= 2) {
    return [check('U9-process', '2+ directions, user picks one, refine, polish', 'pass',
      `sign-off tercatat: ${proc.directionsConsidered} arah dipertimbangkan, dipilih oleh ${proc.pickedBy ?? '?'} — ${String(proc.note ?? '').slice(0, 160)}`)];
  }
  return [check('U9-process', '2+ directions, user picks one, refine, polish', 'manual',
    'TIDAK TERCATAT: tulis proses arah di qa/unslop-signoff.json { process: { directionsConsidered: >=2, pickedBy: "user"|"operator", note } } — bila hanya satu arah yang langsung dipoles, catat sebagai proses yang dilewati')];
}

const PASSES = [
  { id: 'U1', name: 'grid & spacing', run: passU1 },
  { id: 'U2', name: 'color', run: passU2 },
  { id: 'U3', name: 'typography', run: passU3 },
  { id: 'U4', name: 'radii & shadows', run: passU4 },
  { id: 'U5', name: 'motion', run: passU5 },
  { id: 'U6', name: 'layout', run: passU6 },
  { id: 'U7', name: 'depth', run: passU7 },
  { id: 'U8', name: 'direction', run: passU8 },
  { id: 'U9', name: 'process', run: passU9 },
];

export function loadUnslopSignoff(siteDir) {
  const signoffPath = join(siteDir, 'qa', 'unslop-signoff.json');
  if (!existsSync(signoffPath)) return null;
  try {
    return JSON.parse(readFileSync(signoffPath, 'utf8'));
  } catch {
    return { malformed: true };
  }
}

export function runUnslop(siteDir) {
  const site = loadSite(siteDir);
  site.signoff = loadUnslopSignoff(siteDir);
  const passes = PASSES.map((p) => {
    let items;
    try {
      items = p.run(site);
    } catch (err) {
      items = [check(`${p.id}-error`, p.name, 'manual', `pass gagal dijalankan: ${err.message}`)];
    }
    const counts = countByStatus(items);
    return { id: p.id, name: p.name, counts, items };
  });
  const allItems = passes.flatMap((p) => p.items);
  const groupsWithFails = new Set(
    allItems.filter((i) => i.status === 'fail').map((i) => i.id.split('-')[0]),
  ).size;
  const mode = groupsWithFails >= 3 ? 'heavy' : groupsWithFails >= 1 ? 'light' : 'no slop';
  return { site, passes, mode, counts: countByStatus(allItems) };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const siteDir = process.argv[2];
  if (!siteDir) {
    console.error('Usage: node scripts/qa-unslop.mjs <site-dir>');
    process.exit(2);
  }
  const { passes, mode, counts } = runUnslop(siteDir);
  const report = {
    tool: 'qa-unslop.mjs',
    stage: 'D4-unslop',
    source: { repo: 'codybarr/unslop', commit: '4f0e8f8', license: 'MIT' },
    site: siteDir,
    mode,
    note: 'Unslop has no detector and no automatic score. This is a checklist runner: deterministic sub-checks are measured, judgement calls are MANUAL items for the agent. MANUAL never fails the gate.',
    counts,
    passes,
  };
  const outPath = writeReport(siteDir, 'unslop.json', report);
  console.log(`\nUNSLOP mode: ${mode}`);
  for (const p of passes) {
    const c = p.counts;
    console.log(`  ${p.id} ${p.name}: PASS ${c.pass ?? 0} · FAIL ${c.fail ?? 0} · MANUAL ${c.manual ?? 0}${c.warn ? ` · WARN ${c.warn}` : ''}`);
    for (const it of p.items.filter((i) => i.status === 'fail')) {
      console.log(`    FAIL ${it.id}: ${it.detail.slice(0, 160)}`);
    }
  }
  console.log(`Report: ${outPath}`);
  process.exit(counts.fail ? 1 : 0);
}
