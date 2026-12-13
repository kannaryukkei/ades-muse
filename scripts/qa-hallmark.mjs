#!/usr/bin/env node
/**
 * qa-hallmark.mjs — ADES-Muse Fase 15 Bagian C, tahap D3 (review rasa).
 *
 * hallmark (Nutlope/hallmark, MIT, v2.0.0, commit 04977e15) as the taste
 * review gate: the 16 Floor rules are a HARD gate (no ship while a Floor
 * gate FAILs), the Reflex gates are waivable only with a reason + a
 * re-derivable guard, and the 6-axis fingerprint blocks a build that
 * repeats more than 3 of 6 axes with any of the last 3 logged builds.
 * Fase 18 adds Floor 5 as F17 (16 → 17 floor checks; F16 stays the
 * roll-up) and the Finish F1–F26 structured intake (answered, never
 * blocking) via runFinishIntake(). Fase 19 (resume lapis Test): id
 * Floor 5 diganti jadi F05x — F17 bertabrakan dengan Finish F17
 * hallmark (text sliver at 1440, di finish-intake.json). Pemetaan:
 * F05x = Floor 5 ADES (dulu F17); F17 = Finish hallmark, tidak berubah.
 *
 * What this script is and is not:
 * - Floor gates that can be decided from code are decided from code
 *   (token-only colours/fonts, transition:all, italic word, overflow-x,
 *   focus-visible, invented proof, eyebrow/tracked-caps, middle-dot meta,
 *   purple-blue gradient, card-in-card, emoji-as-icon, word budget,
 *   hero text blocks, capped container, CSS stamp, reduced-motion).
 * - Floor gates that need a render (hero fits 1280x800, words per 900px
 *   window, accent coverage, h2 size, photo fraction, overflow) run in
 *   headless Chromium when it launches; without a browser they are
 *   NOT_VERIFIED and the gate cannot pass (same rule as qa-site.mjs).
 * - The judged third of hallmark (gates class J) is NOT automated here.
 *   It belongs to the reviewer agent following docs/qa/review-procedure.md
 *   (dual-agent, 5 personas, "The brief wins"). This script records the
 *   reviewer's verdicts; it does not invent them.
 * - The pre-emit critique (6 axes P/H/E/S/R/V, 1-5) is a REVIEWER
 *   judgement supplied via --critique <file.json>. Any axis under 3
 *   blocks the build ("revision first"). Without the file the critique
 *   is NOT_PROVIDED, never silently passed.
 * - ADES exception (user decision 12 Des 2026, Fase 15 §B conflict (a)):
 *   fictional examples labelled "Contoh — ilustrasi, bukan klien nyata"
 *   are ALLOWED. Floor 8 (no invented proof) FAILs only unlabelled
 *   invented proof. The deviation from hallmark's absolute Floor 8 is
 *   recorded in the report, not hidden.
 * - Waivers: Reflex gates only, reason >= 24 chars, no boilerplate,
 *   guard required, same gate waived 3 builds in a row = house style
 *   (warning). A waiver naming a Floor gate is rejected outright.
 *   Waivers live in <site>/qa/hallmark-waivers.json.
 * - Fingerprint log: <site>/qa/fingerprint-log.json (last 3 builds).
 *   --record appends the current fingerprint after a run.
 *
 * Usage: node scripts/qa-hallmark.mjs <site-dir> [--record]
 *          [--critique <critique.json>] [--waivers <file>]
 *   Writes <site>/qa/hallmark.json. Exit 1 on any open Floor FAIL,
 *   any open (unwaived) Reflex, or any critique axis < 3.
 */
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  loadSite, lineAt, visibleText, wordCount, allCssRules, parseDeclarations,
  pxValues, containsEmoji, isDeadRule, scanInventedProof, validateWaiver, loadWaivers,
  HALLMARK_WAIVER_MAX_CONSECUTIVE, check, countByStatus, writeReport,
} from './qa-review-shared.mjs';
import { wordBudget, WORDS_PER_WINDOW, PROSE_EXCLUDE_SELECTOR } from '../src/compiler/site-kind.mjs';
import { acquireBrowser } from './browser-pool.mjs';

// ---------------------------------------------------------------------------
// Small scanners
// ---------------------------------------------------------------------------

function firstStyleBlock(site) {
  return site.cssBlocks[0] ?? null;
}

function heroHtml(site) {
  const m = site.html.match(/<section\b[^>]*class\s*=\s*"[^"]*hero[^"]*"[^>]*>([\s\S]*?)<\/section>/i);
  return m ? m[1] : '';
}

function sectionBodies(site) {
  const out = [];
  const re = /<section\b([^>]*)>([\s\S]*?)<\/section>/gi;
  let m;
  while ((m = re.exec(site.html)) !== null) {
    out.push({ attrs: m[1], body: m[2], line: lineAt(site.html, m.index) });
  }
  return out;
}

/**
 * Fase 17 (checker correction, F09): does the HTML contain a card
 * NESTED inside another card? The original regex matched any two class
 * attributes containing "card" within 2000 characters — including
 * SIBLING cards in a grid (the v12 showcase: 3 sibling .showcase-card
 * articles; Roda Pagi's 6 sibling .opt-card labels). Siblings are not
 * card-in-card; only nesting is. This scans tags with a stack, so a
 * card element fails only when an ANCESTOR element is also a card. A
 * "card element" is an element with a class token exactly `card` or
 * ending in `-card` (showcase-card, opt-card, ref-card) — a plural
 * container (`cards`) or a grid (`card-grid`) is not a card.
 * <script>/<style> blocks and comments are stripped first so JS/CSS
 * text cannot fake tags.
 */
export function hasCardInCard(html) {
  const clean = String(html ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  const stack = [];
  const re = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g;
  let m;
  while ((m = re.exec(clean)) !== null) {
    const [full, tag, attrs] = m;
    const name = tag.toLowerCase();
    if (full.startsWith('</')) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].name === name) { stack.length = i; break; }
      }
      continue;
    }
    const cls = /class\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? '';
    const isCard = cls.split(/\s+/).some((t) => t === 'card' || t.endsWith('-card'));
    if (isCard && stack.some((ancestor) => ancestor.isCard)) return true;
    if (!full.endsWith('/>') && !VOID.has(name)) stack.push({ name, isCard });
  }
  return false;
}

/** Evaluate a CSS clamp()/min()/max() length at a viewport width (px). */
export function evalCssLength(value, viewportPx) {
  if (typeof value !== 'string') return null;
  const toPx = (token) => {
    const m = token.trim().match(/^(-?[\d.]+)(px|rem|em|vw|vh|%)$/);
    if (!m) return null;
    const n = Number(m[1]);
    if (m[2] === 'px') return n;
    if (m[2] === 'rem' || m[2] === 'em') return n * 16;
    if (m[2] === 'vw') return (n / 100) * viewportPx;
    if (m[2] === 'vh') return (n / 100) * 900; // reference height for vh
    return null;
  };
  const v = value.trim();
  const clamp = v.match(/^clamp\((.+),(.+),(.+)\)$/);
  if (clamp) {
    const [lo, mid, hi] = [clamp[1], clamp[2], clamp[3]].map(toPx);
    if (lo === null || mid === null || hi === null) return null;
    return Math.min(Math.max(mid, lo), hi);
  }
  const min = v.match(/^min\((.+)\)$/);
  if (min) {
    const parts = min[1].split(',').map(toPx);
    if (parts.some((p) => p === null)) return null;
    return Math.min(...parts);
  }
  const max = v.match(/^max\((.+)\)$/);
  if (max) {
    const parts = max[1].split(',').map(toPx);
    if (parts.some((p) => p === null)) return null;
    return Math.max(...parts);
  }
  return toPx(v);
}

// ---------------------------------------------------------------------------
// Floor gates (static). IDs F01..F16 follow SKILL.md "The Floor" 1..16.
// ---------------------------------------------------------------------------

export const FLOOR_GATES = [
  {
    id: 'F01', floor: 1, name: 'All colours/fonts through :root tokens',
    run(site) {
      const rules = allCssRules(site);
      const bad = [];
      for (const r of rules) {
        if (r.selector.trim() === ':root') continue;
        // @font-face DEFINES a family name — it does not use one.
        if (r.selector.trim().startsWith('@font-face')) continue;
        if (isDeadRule(r, site.html)) continue;
        const d = parseDeclarations(r.declarations);
        const colourLiteral = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(d.color ?? '')
          || /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(d.background ?? '')
          || /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(d['background-color'] ?? '')
          || /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(d['border-color'] ?? '')
          || /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(d['box-shadow'] ?? '');
        // A pure var(--token) reference IS tokenised — only a literal
        // family name (or a var() mixed with literals) fails.
        const fontVal = (d['font-family'] ?? '').trim();
        const fontLiteral = fontVal !== '' && !/^var\(--[^)]+\)$/.test(fontVal);
        if (colourLiteral || fontLiteral) {
          bad.push({ selector: r.selector, line: r.line, what: colourLiteral ? 'warna literal' : 'font-family literal' });
        }
      }
      return bad.length
        ? check('F01', 'Colours/fonts through :root tokens', 'fail',
          `${bad.length} deklarasi di luar :root memakai ${bad[0].what} (${bad[0].selector}, baris ${bad[0].line}) — token-kan dulu`, { line: bad[0].line })
        : check('F01', 'Colours/fonts through :root tokens', 'pass', 'semua warna/font lewat token :root');
    },
  },
  {
    id: 'F02', floor: 2, name: 'Never transition: all; never animate width/height/top/left',
    run(site) {
      const rules = allCssRules(site);
      const bad = rules.filter((r) => !isDeadRule(r, site.html)
        && (/transition\s*:[^;]*\ball\b/i.test(r.declarations)
          || /\b(width|height|top|left|margin|padding)\b/.test(parseDeclarations(r.declarations).transition ?? '')
          || /\b(width|height|top|left)\b/.test(parseDeclarations(r.declarations).animation ?? '')));
      return bad.length
        ? check('F02', 'No transition:all; no layout-property animation', 'fail',
          `${bad[0].selector} (baris ${bad[0].line})`, { line: bad[0].line })
        : check('F02', 'No transition:all; no layout-property animation', 'pass', 'tidak ada transition:all / animasi properti layout');
    },
  },
  {
    id: 'F03', floor: 3, name: 'Never one italic word inside a roman heading',
    run(site) {
      const bad = [];
      for (const m of site.html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)) {
        const inner = m[1];
        const ems = [...inner.matchAll(/<(em|i)\b[^>]*>([\s\S]*?)<\/(em|i)>/gi)];
        for (const em of ems) {
          if (wordCount(visibleText(em[2])) <= 2) bad.push({ line: lineAt(site.html, m.index), word: visibleText(em[2]) });
        }
      }
      return bad.length
        ? check('F03', 'No single italic word in a roman heading', 'fail',
          `kata italic "${bad[0].word}" di dalam heading roman (baris ${bad[0].line})`, { line: bad[0].line })
        : check('F03', 'No single italic word in a roman heading', 'pass', 'tidak ada kata italic tunggal di heading roman');
    },
  },
  {
    id: 'F04', floor: 4, name: 'overflow-x: clip on html+body; never hidden / 100vw',
    run(site) {
      const rules = allCssRules(site);
      const htmlBody = rules.filter((r) => /^(html|body)$/.test(r.selector.trim()));
      const clipped = htmlBody.some((r) => /overflow-x\s*:\s*clip/.test(r.declarations));
      const hidden = htmlBody.some((r) => /overflow-x\s*:\s*hidden/.test(r.declarations));
      const vw100 = rules.some((r) => !isDeadRule(r, site.html) && /\b100vw\b/.test(r.declarations));
      if (clipped && !vw100) return check('F04', 'overflow-x: clip; no 100vw', 'pass', 'html/body overflow-x: clip, tanpa 100vw');
      const problems = [];
      if (hidden) problems.push('overflow-x: hidden dipakai (harus clip)');
      if (!clipped) problems.push('html/body tanpa overflow-x: clip');
      if (vw100) problems.push('ada 100vw di CSS yang hidup');
      return check('F04', 'overflow-x: clip; no 100vw', 'fail', problems.join('; '));
    },
  },
  {
    id: 'F05x', floor: 5, name: 'Grid images shrink (minmax(0,1fr) tracks or min-width:0 items); display heads overflow-wrap + min-width:0',
    run(site) {
      // Hallmark Floor 5 (audit hallmark.md:41 butir 5): image grids use
      // minmax(0, 1fr) so items can shrink; display heads get
      // overflow-wrap: break-word + min-width: 0. ADES ADAPTASI TERCATAT
      // (Fase 18, lihat docs/qa/orchestration.md §3.4): the literal
      // minmax(0, 1fr) track form is NOT used on auto-fit card grids —
      // with min 0, auto-fit fits one track per ITEM, so 3 cards squeeze
      // into 3 narrow columns at 390px (measured layout regression).
      // The equivalent guard is min-width: 0 on the grid ITEMS (track
      // minimum 240/280px still governs column count, so layout is
      // unchanged; long content inside an item can shrink instead of
      // blowing the track out). Either form passes; neither = FAIL.
      const problems = [];
      const liveRules = allCssRules(site).filter((r) => !isDeadRule(r, site.html));
      const imageGridRe = /(cards|cases|refs|showcase-grid|gallery|figures|hscroll)/i;
      for (const r of liveRules) {
        const d = parseDeclarations(r.declarations);
        const cols = d['grid-template-columns'] ?? '';
        if (!imageGridRe.test(r.selector) || !/minmax\(/.test(cols)) continue;
        const trackOk = /minmax\(\s*0\s*,/.test(cols);
        const base = r.selector.trim();
        const itemOk = liveRules.some((ir) => ir.selector.split(',').some((sel) => sel.trim() === `${base}>*`)
          && /min-width\s*:\s*0/.test(ir.declarations));
        if (!trackOk && !itemOk) {
          problems.push(`${r.selector} memakai ${cols.trim()} tanpa minmax(0, …) dan tanpa min-width:0 pada itemnya (baris ${r.line})`);
        }
      }
      // Display heads: per heading LEVEL (h1 / h2) — a property counts
      // when ANY live rule whose selector ends in that heading declares
      // it. Contextual overrides (".hero h1 .line", color-only
      // "section:nth-of-type(odd) h2") are not base head rules and must
      // not fail the gate by omitting it.
      for (const level of ['h1', 'h2']) {
        const endRe = new RegExp(`(^|[\\s>+~])${level}$`);
        const decls = liveRules
          .filter((r) => r.selector.split(',').some((sel) => endRe.test(sel.trim())))
          .map((r) => parseDeclarations(r.declarations));
        if (!decls.length) continue;
        const wrapOk = decls.some((d) => d['overflow-wrap'] === 'break-word');
        const minOk = decls.some((d) => (d['min-width'] ?? '').trim() === '0');
        if (!wrapOk || !minOk) {
          problems.push(`display head "${level}" tanpa ${[!wrapOk && 'overflow-wrap:break-word', !minOk && 'min-width:0'].filter(Boolean).join(' + ')}`);
        }
      }
      return problems.length
        ? check('F05x', 'Floor 5: shrinkable image grids + display-head wrap', 'fail', problems.join('; '))
        : check('F05x', 'Floor 5: shrinkable image grids + display-head wrap', 'pass', 'grid gambar bisa menyusut (minmax(0,1fr) atau min-width:0 item); display head overflow-wrap:break-word + min-width:0');
    },
  },
  {
    id: 'F05', floor: 6, name: 'Every interactive element has instant :focus-visible',
    run(site) {
      const rules = allCssRules(site);
      const ok = rules.some((r) => r.selector.includes(':focus-visible')
        && /(^|;)\s*(outline|box-shadow)\s*:/.test(r.declarations));
      return ok
        ? check('F05', 'Instant :focus-visible on interactive elements', 'pass', ':focus-visible dengan outline/box-shadow ditemukan')
        : check('F05', 'Instant :focus-visible on interactive elements', 'fail', 'tidak ada :focus-visible instan di CSS');
    },
  },
  {
    id: 'F06', floor: 8, name: 'Never invented metrics/testimonials/logo-wall/case studies',
    run(site) {
      const { findings, sections } = scanInventedProof(site);
      if (!findings.length) {
        return check('F06', 'No invented proof', 'pass',
          sections.length
            ? `${sections.length} section bukti diperiksa — contoh berlabel "Contoh" diizinkan (pengecualian tertulis ADES, putusan user 12 Des 2026)`
            : 'tidak ada section bukti (testimoni/studi kasus) di halaman');
      }
      return check('F06', 'No invented proof', 'fail',
        `${findings.length} bukti karangan tanpa label: ${findings[0].detail} (section "${findings[0].section}", baris ${findings[0].line})`,
        { line: findings[0].line });
    },
  },
  {
    id: 'F07', floor: 9, name: 'Never eyebrow; never tracked-caps labels',
    run(site) {
      const rules = allCssRules(site);
      const bad = [];
      for (const r of rules) {
        const d = parseDeclarations(r.declarations);
        const tracking = d['letter-spacing'] ? Number.parseFloat(d['letter-spacing']) : 0;
        const trackingEm = /em$/.test(d['letter-spacing'] ?? '') ? tracking : tracking / 16;
        const size = d['font-size'] ? evalCssLength(d['font-size'], 1440) : null;
        const isLabel = /text-transform\s*:\s*uppercase/.test(r.declarations)
          && trackingEm > 0.03
          && (size === null || size <= 15);
        if (isLabel && !isDeadRule(r, site.html)) bad.push({ selector: r.selector, line: r.line });
      }
      return bad.length
        ? check('F07', 'No eyebrow / tracked-caps labels', 'fail',
          `label tracked-caps ditemukan: ${bad[0].selector} (baris ${bad[0].line})${bad.length > 1 ? ` +${bad.length - 1} lagi` : ''}`, { line: bad[0].line })
        : check('F07', 'No eyebrow / tracked-caps labels', 'pass', 'tidak ada eyebrow / label tracked-caps (≤15px, uppercase, tracking >0.03em)');
    },
  },
  {
    id: 'F08', floor: 10, name: 'Never middle-dot-joined meta strings',
    run(site) {
      const text = visibleText(site.html);
      const idx = text.indexOf(' · ');
      if (idx === -1) return check('F08', 'No middle-dot meta strings', 'pass', 'tidak ada string meta gabung middle-dot');
      const ctx = text.slice(Math.max(0, idx - 40), idx + 45);
      return check('F08', 'No middle-dot meta strings', 'fail',
        `meta string gabung "·" ditemukan: "…${ctx}…" — tulis sebagai kalimat biasa`);
    },
  },
  {
    id: 'F09', floor: 11, name: 'Never purple→blue gradient, card-in-card, emoji as icon',
    run(site) {
      const problems = [];
      const purpleBlue = /linear-gradient\([^)]*(purple|violet|#8b5cf6|#7c3aed|#a855f7)[^)]*(blue|#3b82f6|#2563eb|#60a5fa)|linear-gradient\([^)]*(blue|#3b82f6|#2563eb)[^)]*(purple|violet|#8b5cf6|#7c3aed)/i.test(site.html);
      if (purpleBlue) problems.push('gradien ungu→biru ditemukan');
      // Fase 17: hasCardInCard tests NESTING, not proximity — the old
      // regex failed any two "card" classes within 2000 chars, including
      // sibling cards in a grid (v12 showcase, Roda Pagi opt-cards).
      if (hasCardInCard(site.html)) problems.push('card di dalam card ditemukan');
      const text = visibleText(site.html);
      if (containsEmoji(text)) problems.push('emoji dipakai sebagai ikon/dekorasi di teks terlihat');
      return problems.length
        ? check('F09', 'No purple-blue gradient / card-in-card / emoji icon', 'fail', problems.join('; '))
        : check('F09', 'No purple-blue gradient / card-in-card / emoji icon', 'pass', 'tidak ada gradien ungu→biru, card-dalam-card, atau emoji sebagai ikon');
    },
  },
  {
    id: 'F10', floor: 12, name: 'Hero: headline + sentence + primary action + focal point visible at 1280x800',
    run() {
      // Rendered only — see auditRenderedHallmark(). Without a browser this
      // gate cannot be decided and stays NOT_VERIFIED (never a silent pass).
      return check('F10', 'Hero fits 1280x800 without scrolling', 'not_verified', 'butuh render (Playwright) — belum diukur');
    },
  },
  {
    id: 'F11', floor: 13, name: '~80 words per screen; page budget 450 visible words',
    run(site) {
      // Kalibrasi per jenis situs (docs/qa/site-kind-calibration.md):
      // landing tetap 450; fungsional 450 + tunjangan per unit fungsional
      // (layanan/FAQ/langkah form/footer) yang dihitung dari struktur
      // halaman, bukan dari jumlah kata render.
      const budget = wordBudget(site);
      const total = wordCount(visibleText(site.html));
      const breakdown = budget.allowances.length
        ? ` (${budget.kind}: 450 + ${budget.allowances.map((a) => `${a.count}×${a.label} ${a.words}`).join(' + ')} = ${budget.total})`
        : ` (${budget.kind}: 450)`;
      if (total > budget.total) {
        return check('F11', `Word budget: <=${budget.total} visible words`, 'fail',
          `${total} kata terlihat di halaman (anggaran ${budget.kind}: ${budget.total})${breakdown} — potong sebelum bicara soal rasa`);
      }
      return check('F11', `Word budget: <=${budget.total} visible words`, 'pass', `${total} kata terlihat (anggaran ${budget.total})${breakdown}`);
    },
  },
  {
    id: 'F12', floor: 13, name: 'Hero: at most 2 text blocks before its actions',
    run(site) {
      const hero = heroHtml(site);
      if (!hero) return check('F12', 'Hero: <=2 text blocks before actions', 'na', 'tidak ada section hero');
      // The demo frame (visual + fallback link) is not a prose block.
      // Strip it by div-depth counting: a regex cannot match the frame's
      // closing tag reliably (nested divs).
      const stripDemoFrame = (html) => {
        const start = html.search(/<div\b[^>]*class\s*=\s*"[^"]*hero-demo-frame[^"]*"[^>]*>/i);
        if (start === -1) return html;
        const tagRe = /<\/?div\b[^>]*>/gi;
        tagRe.lastIndex = start;
        let depth = 0;
        let m;
        while ((m = tagRe.exec(html)) !== null) {
          depth += m[0].startsWith('</') ? -1 : 1;
          if (depth === 0) return html.slice(0, start) + html.slice(tagRe.lastIndex);
        }
        return html;
      };
      const heroNoDemo = stripDemoFrame(hero);
      const beforeCta = heroNoDemo.split(/<a\b[^>]*class\s*=\s*"[^"]*(cta|btn)[^"]*"/i)[0];
      const blocks = [...beforeCta.matchAll(/<(h1|h2|p)\b[^>]*>([\s\S]*?)<\/(h1|h2|p)>/gi)]
        .filter((m) => wordCount(visibleText(m[2])) > 0);
      return blocks.length > 2
        ? check('F12', 'Hero: <=2 text blocks before actions', 'fail',
          `${blocks.length} blok teks sebelum aksi hero (maks 2) — hero terlalu banyak bicara sebelum menjual`)
        : check('F12', 'Hero: <=2 text blocks before actions', 'pass', `${blocks.length} blok teks sebelum aksi hero`);
    },
  },
  {
    id: 'F13', floor: 14, name: 'Container capped & centred (gutters grow at 1920, measure does not)',
    run(site) {
      const rules = allCssRules(site);
      const wrap = rules.find((r) => /\.wrap|\.container/.test(r.selector)
        && /max-width/.test(r.declarations));
      if (!wrap) return check('F13', 'Container capped & centred', 'fail', 'tidak ada container dengan max-width');
      const d = parseDeclarations(wrap.declarations);
      const centred = /margin\s*:\s*0\s+auto|margin-(left|right)\s*:\s*auto/.test(wrap.declarations);
      return centred
        ? check('F13', 'Container capped & centred', 'pass', `${wrap.selector}: max-width ${d['max-width']}, centred`)
        : check('F13', 'Container capped & centred', 'fail', `${wrap.selector} punya max-width tapi tidak centred (margin auto)`);
    },
  },
  {
    id: 'F14', floor: 15, name: 'First line of CSS is the build stamp',
    run(site) {
      const block = firstStyleBlock(site);
      if (!block) return check('F14', 'First CSS line is the stamp', 'fail', 'tidak ada blok <style> di halaman');
      const firstLine = block.css.split('\n').find((l) => l.trim() !== '') ?? '';
      const stamped = /^\s*\/\*.*\*\/\s*$/.test(firstLine.trim()) || /^\s*\/\*/.test(firstLine.trim());
      return stamped
        ? check('F14', 'First CSS line is the stamp', 'pass', `stamp: ${firstLine.trim().slice(0, 80)}`)
        : check('F14', 'First CSS line is the stamp', 'fail',
          `baris pertama CSS bukan stamp ("${firstLine.trim().slice(0, 60)}") — compiler harus meng-emit /* ADES · … */ sebagai baris pertama (compile.mjs, di luar cakupan W2)`, { line: block.startLine });
    },
  },
  {
    id: 'F15', floor: 7, name: 'Reduced-motion fallback; content visible with scripts off',
    run(site) {
      const hasReduced = /prefers-reduced-motion/.test(site.html);
      const rules = allCssRules(site);
      // Only unconditional rules that hide whole content elements count.
      // Excluded: rules inside @media (responsive behaviour, e.g. nav
      // hidden on mobile), dead rules, pseudo-elements, and <br> hiding
      // (layout, not content). `.visually-hidden` is intentional AT-only
      // text, not hidden content.
      const cssHides = rules.some((r) => {
        if (r.media !== null || isDeadRule(r, site.html)) return false;
        if (/::?(before|after)/.test(r.selector)) return false;
        if (/\bbr\b/.test(r.selector.replace(/::?[a-z-]+/g, ''))) return false;
        const bare = r.selector.replace(/::?[a-zA-Z-]+(\([^)]*\))?/g, '').trim();
        const targetsContent = /(^|[\s>+~,])(\.reveal|main|section|\.hero|body)(\s|$|[.#:[])/.test(bare)
          || bare === '.reveal' || bare === 'main' || bare === 'section' || bare === '.hero';
        return targetsContent && /display\s*:\s*none|visibility\s*:\s*hidden/.test(r.declarations);
      });
      if (hasReduced && !cssHides) return check('F15', 'Reduced-motion fallback; visible without JS', 'pass', 'guard prefers-reduced-motion ada; konten tidak disembunyikan CSS');
      const problems = [];
      if (!hasReduced) problems.push('tidak ada guard prefers-reduced-motion');
      if (cssHides) problems.push('CSS menyembunyikan konten (konten harus terlihat saat script mati)');
      return check('F15', 'Reduced-motion fallback; visible without JS', 'fail', problems.join('; '));
    },
  },
];

// F16 is a roll-up, computed in runHallmark(): the run is clean only when
// every other Floor gate passes ("run sloplint --render, fix all FAILs").

// ---------------------------------------------------------------------------
// Reflex gates (waivable with reason + guard). IDs follow gates.md.
// ---------------------------------------------------------------------------

export const REFLEX_GATES = [
  {
    id: 'R23', gate: 23, name: 'Accent past ~5% of any viewport without a declared posture',
    run(site) {
      // Static proxy: signal-coloured elements vs the contract cap.
      // Counts both the literal hex and var() references to the :root
      // token that holds it (most ADES signal usage is var(--c-signal)).
      // The rendered measurement (accent area %) lives in
      // auditRenderedHallmark() and replaces this record when a browser runs.
      const cap = site.contract?.colorRoles?.signalMaxElements
        ?? site.contract?.colorRoles?.signalCap ?? 6;
      const signalHex = (site.contract?.colorRoles?.signalHex ?? '').toLowerCase();
      const rules = allCssRules(site);
      const signalVars = new Set();
      for (const r of rules) {
        if (r.selector.trim() !== ':root') continue;
        const d = parseDeclarations(r.declarations);
        for (const [prop, value] of Object.entries(d)) {
          if (signalHex && value.toLowerCase().includes(signalHex)) signalVars.add(prop);
        }
      }
      const usesSignal = (decls) => {
        if (signalHex && decls.toLowerCase().includes(signalHex)) return true;
        return [...signalVars].some((v) => decls.includes(`var(${v})`));
      };
      const signalRules = rules.filter((r) => !isDeadRule(r, site.html) && usesSignal(r.declarations));
      const placements = site.contract?.colorRoles?.signalPlacements ?? [];
      return check('R23', 'Accent past ~5% of viewport', 'manual',
        `proxy statis: ${signalRules.length} aturan memakai ${signalHex || 'warna sinyal'} (cap kontrak: ${cap}; penempatan tercatat: ${placements.join(', ') || 'tidak ada'}) — persentase area aksen di viewport hanya bisa diukur dari render; lihat rendered.accentPct`);
    },
  },
  {
    id: 'R59', gate: 59, name: 'Gap under 120px between sections, or every gap the same',
    run(site) {
      const rules = allCssRules(site);
      const gapOf = (d) => {
        const v = d['padding-top'] ?? (d.padding ? d.padding.trim().split(/\s+/)[0] : null);
        return v ? pxValues(v)[0] ?? null : null;
      };
      // Fase 16: gap diukur di 1440 — media yang berlaku di sana adalah
      // tanpa media, min-width <=1440, atau max-width >=1440. Aturan
      // per-section (section#id) mengalahkan aturan dasar `section`
      // (spesifisitas); aturan dasar adalah fallback, bukan gap yang
      // diterapkan. Dulu checker hanya membaca aturan `section` —
      // sehingga gap per-section (kontrak gapPx) tidak pernah terlihat
      // dan R59 selalu gagal dengan "semua gap sama (88px)".
      const appliesAt1440 = (media) => {
        if (media === null || media === undefined) return true;
        const min = String(media).match(/min-width\s*:\s*(\d+)px/);
        if (min) return Number(min[1]) <= 1440;
        const max = String(media).match(/max-width\s*:\s*(\d+)px/);
        if (max) return Number(max[1]) >= 1440;
        return false;
      };
      let baseGap = null;
      const perSection = new Map();
      for (const r of rules) {
        if (!appliesAt1440(r.media)) continue;
        const sel = r.selector.trim();
        const d = parseDeclarations(r.declarations);
        if (sel === 'section') {
          const g = gapOf(d);
          if (g !== null) baseGap = g;
        } else {
          const m = sel.match(/^section#([A-Za-z0-9_-]+)$/);
          if (m) {
            const g = gapOf(d);
            if (g !== null) perSection.set(m[1], g);
          }
        }
      }
      const ids = [...site.html.matchAll(/<section\b[^>]*\bid\s*=\s*"([^"]+)"/gi)].map((m) => m[1]);
      const gaps = ids.map((id) => perSection.get(id) ?? baseGap).filter((g) => g !== null && g !== undefined);
      const paddings = gaps.length > 0 ? gaps : (baseGap !== null ? [baseGap] : []);
      if (!paddings.length) return check('R59', 'Section gaps: >=120px and varied', 'na', 'tidak ada padding section yang terukur di CSS');
      const allSame = paddings.every((p) => p === paddings[0]);
      const under120 = paddings.some((p) => p > 0 && p < 120);
      if (allSame) {
        return check('R59', 'Section gaps: >=120px and varied', 'fail',
          `semua gap antar-section sama (${paddings[0]}px) — gate 59 kena harfiah ("every gap the same")`);
      }
      if (under120) {
        return check('R59', 'Section gaps: >=120px and varied', 'fail', `ada gap section ${Math.min(...paddings.filter((p) => p > 0))}px (<120px)`);
      }
      return check('R59', 'Section gaps: >=120px and varied', 'pass', `gap section bervariasi (${[...new Set(paddings)].join('/') }px)`);
    },
  },
  {
    id: 'R69', gate: 69, name: 'The same fact in >=4 sections',
    run(site) {
      const sections = sectionBodies(site);
      const texts = sections.map((s) => visibleText(s.body));
      // Distinctive repeated facts: numbers (467/467, 24 jam, Rp…) and
      // repeated phrases. A fact counts when it appears in >=4 sections.
      const candidates = new Map();
      for (const t of texts) {
        const nums = new Set([...t.matchAll(/\b\d[\d.,]*\s*(?:\/\d+|×|%|jam|hari|Rp)?/g)].map((m) => m[0].trim()));
        for (const n of nums) {
          if (/\d{2,}/.test(n) || /×|%/.test(n)) candidates.set(n, (candidates.get(n) ?? 0) + 1);
        }
      }
      const repeated = [...candidates.entries()].filter(([, n]) => n >= 4)
        .sort((a, b) => b[1] - a[1]);
      return repeated.length
        ? check('R69', 'Same fact in >=4 sections', 'fail',
          `fakta yang sama di >=4 section: ${repeated.slice(0, 3).map(([f, n]) => `"${f}" (${n}×)`).join(', ')} — satu rumah per fakta`)
        : check('R69', 'Same fact in >=4 sections', 'pass', 'tidak ada fakta yang berulang di >=4 section');
    },
  },
  {
    id: 'R77', gate: 77, name: 'Section without mass (no visual >=300px, no set of three, no list/table)',
    run(site) {
      const sections = sectionBodies(site);
      const thin = sections.filter((s) => {
        const words = wordCount(visibleText(s.body));
        // "Mass" per gate 77: a visual >=300px tall, a set of three
        // across, a list/table of three rows, or a statement at the
        // section size. Static proxies for each, in order:
        const hasVisual = /<img|<video/.test(s.body);
        const hasList = /<(ul|ol|table)/.test(s.body)
          // Fase 16: baris ledger (div.ledger-row) ADALAH daftar 3 baris
          // — bentuknya div, bukan <ul>, tapi isinya daftar data.
          || (s.body.match(/ledger-row/g) ?? []).length >= 3;
        const details = (s.body.match(/<details/g) ?? []).length;
        const hasSetOfThree = details >= 3
          || (s.body.match(/<article\b/g) ?? []).length >= 3
          || (s.body.match(/<li\b/g) ?? []).length >= 3;
        const hasStatement = /class\s*=\s*"[^"]*(statement|big-)[^"]*"/i.test(s.body)
          || /<blockquote/.test(s.body)
          // Fase 16: cta-band (pita gelap selebar halaman + h2 besar +
          // CTA) ADALAH statement seukuran section — massanya visual,
          // bukan jumlah kata. Kelasnya ada di <section> (attrs), bukan
          // di body.
          || /cta-band/i.test(s.attrs)
          || (/<h2/.test(s.body) && words >= 30 && /<a\b[^>]*class\s*=\s*"[^"]*(cta|btn)[^"]*"/i.test(s.body));
        const hasMass = hasVisual || hasList || hasSetOfThree || hasStatement || words >= 60;
        return !hasMass;
      });
      return thin.length
        ? check('R77', 'Every section has mass', 'fail',
          `${thin.length} section tanpa massa (baris ${thin[0].line}) — tanpa visual >=300px / set 3 / list 3 baris / statement seukuran section`)
        : check('R77', 'Every section has mass', 'pass', `${sections.length} section punya massa`);
    },
  },
  {
    id: 'R78', gate: 78, name: 'Median h2 below the hero under 40px at 1440',
    run(site) {
      const rules = allCssRules(site);
      const sizes = [];
      for (const r of rules) {
        if (/(^|[\s>+~,])h2\b/.test(r.selector) && !isDeadRule(r, site.html)) {
          const d = parseDeclarations(r.declarations);
          if (d['font-size']) {
            const px = evalCssLength(d['font-size'], 1440);
            if (px !== null) sizes.push(px);
          }
        }
      }
      if (!sizes.length) return check('R78', 'Median h2 >=40px at 1440', 'manual', 'ukuran h2 tidak bisa dihitung dari CSS statis — ukur dari render');
      sizes.sort((a, b) => a - b);
      const median = sizes[Math.floor(sizes.length / 2)];
      return median >= 40
        ? check('R78', 'Median h2 >=40px at 1440', 'pass', `median h2 ${median}px di 1440`)
        : check('R78', 'Median h2 >=40px at 1440', 'fail', `median h2 ${median}px di 1440 (<40px)`);
    },
  },
  {
    id: 'R83', gate: 83, name: 'Photographs cover more than ~1/3 of the page below the hero',
    run() {
      return check('R83', 'Photos <=1/3 of page below hero', 'not_verified', 'butuh render — fraksi area foto di bawah hero hanya bisa diukur dari render');
    },
  },
  {
    id: 'R32', gate: 32, name: 'Fingerprint shares >3 of 6 axes with a logged entry',
    run(site, ctx = {}) {
      const fp = fingerprint(site);
      const log = ctx.fingerprintLog ?? [];
      const recent = log.slice(-3);
      const shared = recent.map((entry) => {
        const axes = ['headingPlacement', 'bodyComposition', 'dividerLanguage', 'buttonVoice', 'imageTreatment', 'revealPattern'];
        const same = axes.filter((a) => entry.fingerprint?.[a] === fp[a]);
        return { build: entry.build ?? entry.date ?? '?', shared: same.length, axes: same };
      });
      const worst = shared.sort((a, b) => b.shared - a.shared)[0];
      if (!recent.length) {
        return check('R32', 'Fingerprint vs last 3 builds', 'pass', 'belum ada log fingerprint — tidak ada pembanding (jalankan --record untuk mulai mencatat)');
      }
      if (worst && worst.shared > 3) {
        return check('R32', 'Fingerprint vs last 3 builds', 'fail',
          `fingerprint berbagi ${worst.shared}/6 sumbu dengan build ${worst.build} (${worst.axes.join(', ')}) — ubah komposisi/urutan, bukan cuma kata`);
      }
      return check('R32', 'Fingerprint vs last 3 builds', 'pass',
        `fingerprint berbagi maks ${worst ? worst.shared : 0}/6 sumbu dengan 3 build terakhir`);
    },
  },
];

// ---------------------------------------------------------------------------
// Fingerprint — 6 axes (macrostructures.md). Deterministic from HTML+CSS.
// ---------------------------------------------------------------------------

export function fingerprint(site) {
  const rules = allCssRules(site);
  const text = visibleText(site.html);

  // 1. Heading placement: text-align of h1/h2 (default left).
  let headingPlacement = 'left';
  for (const r of rules) {
    if (/(^|[\s>+~,])h1\b/.test(r.selector) || /(^|[\s>+~,])h2\b/.test(r.selector)) {
      const d = parseDeclarations(r.declarations);
      if (d['text-align']) { headingPlacement = d['text-align']; break; }
    }
  }

  // 2. Body composition: dominant section body pattern.
  const sections = sectionBodies(site);
  let ledger = 0; let grid = 0; let statement = 0;
  for (const s of sections) {
    const body = s.body;
    if (/class\s*=\s*"[^"]*(ledger|row)[^"]*"/i.test(body)) ledger++;
    if (/class\s*=\s*"[^"]*(grid|card)[^"]*"/i.test(body)) grid++;
    if (/<blockquote|class\s*=\s*"[^"]*statement[^"]*"/i.test(body)) statement++;
  }
  const bodyComposition = ledger >= grid && ledger >= statement ? 'ledger'
    : grid >= statement ? 'card-grid' : statement > 0 ? 'statement' : 'mixed';

  // 3. Divider language between sections.
  let dividerLanguage = 'space-only';
  const css = site.cssBlocks.map((b) => b.css).join('\n');
  if (/border-(top|bottom)\s*:\s*[^;]*dotted/.test(css) || /dotted/.test(css)) dividerLanguage = 'dotted-rule';
  else if (/border-(top|bottom)\s*:\s*[^;]*solid/.test(css) || /<hr/.test(site.html)) dividerLanguage = 'solid-rule';

  // 4. Button voice: uppercase tracked vs sentence case.
  let buttonVoice = 'sentence';
  for (const r of rules) {
    if (/\.cta|\.btn|button/.test(r.selector) && /text-transform\s*:\s*uppercase/.test(r.declarations)) {
      buttonVoice = 'uppercase-tracked';
      break;
    }
  }

  // 5. Image treatment.
  const imgs = [...site.html.matchAll(/<img\b[^>]*>/gi)];
  let imageTreatment = 'none';
  if (imgs.length) {
    const srcs = imgs.map((m) => m[0]).join(' ');
    if (/screenshot|tangkapan layar/i.test(srcs)) imageTreatment = 'screenshot';
    else if (/\.jpg|\.jpeg|photo|foto/i.test(srcs)) imageTreatment = 'photo';
    else imageTreatment = 'illustration';
  }

  // 6. Reveal pattern.
  let revealPattern = 'none';
  if (/gsap\.from\([^)]*y\s*:/.test(site.html) && /opacity\s*:\s*0/.test(site.html)) revealPattern = 'fade-slide';
  else if (/opacity\s*:\s*0/.test(site.html) && /transition|animation/.test(css)) revealPattern = 'fade-only';
  else if (/transition|animation|@keyframes/.test(css)) revealPattern = 'other';

  void text;
  return { headingPlacement, bodyComposition, dividerLanguage, buttonVoice, imageTreatment, revealPattern };
}

// ---------------------------------------------------------------------------
// Rendered audit (Playwright). Exported for tests.
// ---------------------------------------------------------------------------

/**
 * Measure the render-dependent Floor/Reflex gates. Returns measurements +
 * check records that REPLACE the static placeholders (F10, R23, R78, R83,
 * F04-overflow). `page` is a Playwright page already at the site URL.
 */
export async function auditRenderedHallmark(page) {
  const data = await page.evaluate((excludeSel) => {
    const viewportWidth = window.innerWidth;
    const hero = document.querySelector('.hero') ?? document.querySelector('section');
    const heroRect = hero ? hero.getBoundingClientRect() : null;
    const heroBottom = heroRect ? heroRect.bottom + window.scrollY : null;
    // Words per 900px window at 1440: walk sections, PROSE words /
    // ceil(height/900). Kalibrasi per jenis situs
    // (docs/qa/site-kind-calibration.md): ambang tetap 80 kata/jendela,
    // tapi yang dihitung hanya kata prosa — data terstruktur (isi <form>,
    // baris harga, ringkasan booking, tabel jam) adalah data yang dicari,
    // bukan dibaca linear, jadi tidak masuk beban baca satu layar.
    const proseWords = (el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n = 0;
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || parent.closest(excludeSel)) continue;
        // innerText semantics: hidden text (closed <details>, display:none)
        // does not count — skip text whose element is not rendered.
        if (parent.offsetParent === null && parent.tagName !== 'BODY') {
          const cs = getComputedStyle(parent);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        }
        n += (node.textContent ?? '').trim().split(/\s+/).filter(Boolean).length;
      }
      return n;
    };
    const sections = [...document.querySelectorAll('section')].map((s) => {
      const r = s.getBoundingClientRect();
      const words = (s.innerText ?? '').trim().split(/\s+/).filter(Boolean).length;
      const prose = proseWords(s);
      return { words, proseWords: prose, height: r.height, perWindow: prose / Math.max(1, Math.ceil(r.height / 900)), padTop: parseFloat(getComputedStyle(s).paddingTop) };
    });
    // Accent coverage: elements whose computed colour/background is the
    // signal hex (from :root --c-signal or the contract colour).
    const root = getComputedStyle(document.documentElement);
    const signal = (root.getPropertyValue('--c-signal') || root.getPropertyValue('--signal') || '#F4600C').trim();
    const toHex = (c) => {
      const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!m) return null;
      return '#' + [1, 2, 3].map((i) => Number(m[i]).toString(16).padStart(2, '0')).join('');
    };
    let accentArea = 0;
    let accentCount = 0;
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      const fg = toHex(cs.color);
      const bg = toHex(cs.backgroundColor);
      if (fg === signal.toLowerCase() || bg === signal.toLowerCase()) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.top < window.innerHeight) {
          accentArea += Math.min(r.width, window.innerWidth) * Math.min(r.height, window.innerHeight);
          accentCount++;
        }
      }
    }
    const h2s = [...document.querySelectorAll('h2')].map((h) => Number.parseFloat(getComputedStyle(h).fontSize));
    h2s.sort((a, b) => a - b);
    const medianH2 = h2s.length ? h2s[Math.floor(h2s.length / 2)] : null;
    // Photo fraction below the hero.
    const heroBottomY = heroRect ? heroRect.bottom + window.scrollY : 0;
    let photoArea = 0;
    let pageArea = 0;
    for (const img of document.querySelectorAll('img')) {
      const r = img.getBoundingClientRect();
      const top = r.top + window.scrollY;
      if (top >= heroBottomY && r.width > 0 && r.height > 0) photoArea += r.width * r.height;
    }
    pageArea = document.body.scrollWidth * Math.max(0, document.body.scrollHeight - heroBottomY);
    return {
      viewportWidth,
      heroBottom,
      heroFits1280x800: null, // measured by the caller at 1280x800
      sections,
      maxWordsPerWindow: sections.length ? Math.max(...sections.map((s) => s.perWindow)) : 0,
      signal,
      accentArea,
      accentCount,
      accentPct: (accentArea / (window.innerWidth * window.innerHeight)) * 100,
      medianH2,
      photoFracBelowHero: pageArea > 0 ? photoArea / pageArea : 0,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  }, PROSE_EXCLUDE_SELECTOR);
  const checks = [];
  // F10 (hero fits 1280x800) is measured by the caller at that viewport;
  // this function only supplies the supporting measurements below.
  checks.push(data.maxWordsPerWindow > WORDS_PER_WINDOW
    ? check('F11w', `Words per 900px window <=${WORDS_PER_WINDOW} at 1440 (prose only)`, 'fail', `jendela terpadat ${Math.round(data.maxWordsPerWindow)} kata prosa/900px (>${WORDS_PER_WINDOW})`)
    : check('F11w', `Words per 900px window <=${WORDS_PER_WINDOW} at 1440 (prose only)`, 'pass', `jendela terpadat ${Math.round(data.maxWordsPerWindow)} kata prosa/900px`));
  checks.push(data.accentPct > 8
    ? check('R23r', 'Accent render coverage <=8%', 'fail', `aksen menutupi ${data.accentPct.toFixed(1)}% viewport pertama (${data.accentCount} elemen ${data.signal})`)
    : check('R23r', 'Accent render coverage <=8%', data.accentPct > 5 ? 'warn' : 'pass',
      `aksen menutupi ${data.accentPct.toFixed(1)}% viewport pertama (${data.accentCount} elemen)`));
  if (data.medianH2 !== null) {
    checks.push(data.medianH2 >= 40
      ? check('R78r', 'Median h2 >=40px at 1440 (rendered)', 'pass', `median h2 ${data.medianH2}px`)
      : check('R78r', 'Median h2 >=40px at 1440 (rendered)', 'fail', `median h2 ${data.medianH2}px (<40px)`));
  }
  checks.push(data.photoFracBelowHero > 1 / 3
    ? check('R83r', 'Photos <=1/3 of page below hero (rendered)', 'fail', `foto menutupi ${(data.photoFracBelowHero * 100).toFixed(0)}% halaman di bawah hero`)
    : check('R83r', 'Photos <=1/3 of page below hero (rendered)', 'pass', `foto menutupi ${(data.photoFracBelowHero * 100).toFixed(0)}% halaman di bawah hero`));
  if (data.overflowX) {
    checks.push(check('F04x', 'No horizontal overflow (rendered)', 'fail', 'scrollWidth > clientWidth — ada overflow horizontal di render'));
  }
  return { data, checks };
}

// ---------------------------------------------------------------------------
// Critique intake (pre-emit critique, 6 axes — reviewer judgement)
// ---------------------------------------------------------------------------

const CRITIQUE_AXES = ['P', 'H', 'E', 'S', 'R', 'V'];

export function readCritique(path) {
  if (!path || !existsSync(path)) return { provided: false };
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  const scores = {};
  const problems = [];
  for (const axis of CRITIQUE_AXES) {
    const v = raw[axis] ?? raw.scores?.[axis];
    if (typeof v !== 'number' || v < 1 || v > 5) problems.push(`sumbu ${axis} harus angka 1–5`);
    else scores[axis] = v;
  }
  if (!raw.weakest || !CRITIQUE_AXES.includes(raw.weakest)) problems.push('critique wajib menyebut sumbu terlemah (weakest)');
  if (!raw.fix || String(raw.fix).trim().length < 10) problems.push('critique wajib menyebut perbaikan yang diambil (fix)');
  const weakestScore = scores[raw.weakest];
  const below3 = Object.entries(scores).filter(([, v]) => v < 3).map(([a]) => a);
  return {
    provided: true,
    scores,
    weakest: raw.weakest,
    fix: raw.fix,
    problems,
    below3,
    blocks: problems.length > 0 || below3.length > 0,
  };
}

/**
 * Fase 18 (Pekerja C): Finish F1–F26 sebagai intake terstruktur.
 * Hallmark Finish checks are ANSWERED, never blocking — before Fase 18
 * they existed only as the first word of the finish-review prose
 * (ship/fix/rebuild). The reviewer answers all 26 items in
 * <site>/qa/finish-intake.json: { items: [{ id: 'F1', status:
 * 'pass'|'fail'|'na', note }] }. Missing file = not provided (never a
 * silent pass); a fail item is recorded, not hidden, and does not
 * block SHIP by itself — it is the judge's structured verdict.
 */
export const FINISH_IDS = Array.from({ length: 26 }, (_, i) => `F${i + 1}`);
export function runFinishIntake(siteDir) {
  const intakePath = join(siteDir, 'qa', 'finish-intake.json');
  if (!existsSync(intakePath)) {
    return { provided: false, note: 'finish-intake.json belum diberikan — 26 Finish F1–F26 belum dijawab reviewer', items: [] };
  }
  let raw;
  try {
    raw = JSON.parse(readFileSync(intakePath, 'utf8'));
  } catch (err) {
    return { provided: false, note: `finish-intake.json tidak bisa dibaca: ${err.message}`, items: [] };
  }
  const byId = new Map((raw.items ?? []).map((it) => [String(it.id), it]));
  const items = FINISH_IDS.map((id) => {
    const it = byId.get(id);
    if (!it) return { id, status: 'na', note: 'tidak dijawab reviewer' };
    const status = ['pass', 'fail', 'na'].includes(it.status) ? it.status : 'na';
    return { id, status, note: String(it.note ?? '').slice(0, 300) };
  });
  const counts = countByStatus(items.map((i) => ({ status: i.status })));
  return { provided: true, answered: [...byId.keys()].filter((id) => FINISH_IDS.includes(id)).length, counts, items };
}

// ---------------------------------------------------------------------------
// Runner + CLI
// ---------------------------------------------------------------------------

export function runHallmarkStatic(siteDir, opts = {}) {
  const site = loadSite(siteDir);
  const floorChecks = FLOOR_GATES.map((g) => {
    try {
      return g.run(site);
    } catch (err) {
      return check(g.id, g.name, 'manual', `cek gagal dijalankan: ${err.message}`);
    }
  });
  const fingerprintLog = (() => {
    const p = join(siteDir, 'qa', 'fingerprint-log.json');
    if (!existsSync(p)) return [];
    try {
      return JSON.parse(readFileSync(p, 'utf8'));
    } catch {
      return [];
    }
  })();
  const reflexChecks = REFLEX_GATES.map((g) => {
    try {
      return g.run(site, { fingerprintLog });
    } catch (err) {
      return check(g.id, g.name, 'manual', `cek gagal dijalankan: ${err.message}`);
    }
  });
  // F16 roll-up: the run is clean only when every other Floor gate passes.
  const floorFail = floorChecks.filter((c) => c.status === 'fail').length;
  const f16 = floorFail === 0
    ? check('F16', 'sloplint --render clean (roll-up: 0 Floor FAIL)', 'pass', 'semua Floor gate lolos')
    : check('F16', 'sloplint --render clean (roll-up: 0 Floor FAIL)', 'fail', `${floorFail} Floor FAIL terbuka — perbaiki dulu`);
  floorChecks.push(f16);
  return { site, floorChecks, reflexChecks, fingerprintLog, fp: fingerprint(site) };
}

/** Apply waivers to reflex checks. Returns { checks, applied, rejected }. */
export function applyWaivers(reflexChecks, waivers, { fingerprintLog = [] } = {}) {
  const floorIds = FLOOR_GATES.map((g) => g.id);
  const applied = [];
  const rejected = [];
  const byGate = new Map();
  for (const w of waivers) {
    const v = validateWaiver(w, { kind: 'hallmark', floorIds });
    if (!v.ok) {
      rejected.push({ waiver: w, errors: v.errors });
      continue;
    }
    const consecutive = (fingerprintLog.filter((e) => e.waivedGate === w.gate).length)
      + (byGate.get(w.gate) ?? 0);
    if (consecutive >= HALLMARK_WAIVER_MAX_CONSECUTIVE) {
      rejected.push({ waiver: w, errors: [`gate ${w.gate} sudah di-waive ${consecutive} build beruntun — itu house style, bukan pengecualian`] });
      continue;
    }
    byGate.set(w.gate, (byGate.get(w.gate) ?? 0) + 1);
    applied.push(w);
  }
  const checks = reflexChecks.map((c) => {
    if (c.status !== 'fail') return c;
    const w = applied.find((x) => x.gate === c.id);
    if (!w) return c;
    return { ...c, status: 'pass', detail: `${c.detail} — DIIZINKAN waiver: ${w.reason} (guard: ${w.guard})`, waived: true };
  });
  return { checks, applied, rejected };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const siteDir = argv.find((a) => !a.startsWith('--'));
  const record = argv.includes('--record');
  const critiqueIdx = argv.indexOf('--critique');
  const critiquePath = critiqueIdx >= 0 ? argv[critiqueIdx + 1] : null;
  if (!siteDir) {
    console.error('Usage: node scripts/qa-hallmark.mjs <site-dir> [--record] [--critique <critique.json>]');
    process.exit(2);
  }
  const { site, floorChecks, reflexChecks, fingerprintLog, fp } = runHallmarkStatic(siteDir);
  const critique = readCritique(critiquePath);
  let waivers = [];
  try {
    waivers = loadWaivers(siteDir, 'hallmark-waivers.json');
  } catch (err) {
    console.error(`hallmark-waivers.json tidak bisa dibaca: ${err.message}`);
    process.exit(2);
  }
  const { checks: reflexAfterWaiver, applied, rejected } = applyWaivers(reflexChecks, waivers, { fingerprintLog });

  // Rendered measurements (best effort — no browser means NOT_VERIFIED).
  let rendered = null;
  let renderedChecks = [];
  try {
    const { chromium } = await import('playwright');
    // Fase 23: pakai browser pool bila ADES_BROWSER_POOL_ENDPOINT diset
    // (orchestrate), kalau tidak launch sendiri seperti dulu.
    const { browser, owned } = await acquireBrowser(chromium);
    let page = null;
    try {
      page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await page.goto(pathToFileURL(resolve(siteDir, 'index.html')).href, { waitUntil: 'load', timeout: 30000 });
      const r1440 = await auditRenderedHallmark(page);
      renderedChecks = r1440.checks;
      rendered = { viewport1440: r1440.data };
      // Hero fit at 1280x800.
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(300);
      const heroFit = await page.evaluate(() => {
        const hero = document.querySelector('.hero') ?? document.querySelector('section');
        if (!hero) return null;
        const r = hero.getBoundingClientRect();
        const cta = document.querySelector('.hero .cta, .hero a[href*="wa.me"]');
        const ctaRect = cta ? cta.getBoundingClientRect() : null;
        return {
          heroBottom: r.bottom,
          ctaVisible: ctaRect ? ctaRect.bottom <= 800 && ctaRect.top >= 0 : null,
          h1Visible: (() => {
            const h1 = document.querySelector('.hero h1');
            if (!h1) return null;
            const hr = h1.getBoundingClientRect();
            return hr.bottom <= 800;
          })(),
        };
      });
      rendered.viewport1280x800 = heroFit;
      const f10 = floorChecks.find((c) => c.id === 'F10');
      if (heroFit) {
        const fits = heroFit.ctaVisible === true && heroFit.h1Visible === true;
        f10.status = fits ? 'pass' : 'fail';
        f10.detail = fits
          ? 'H1 + CTA hero terlihat penuh di 1280x800 tanpa scroll'
          : `hero tidak muat di 1280x800 (hero bottom ${Math.round(heroFit.heroBottom)}px; CTA terlihat: ${heroFit.ctaVisible}; H1 terlihat: ${heroFit.h1Visible})`;
      }
      // Fase 16 (R59, pola yang sama seperti F10): gap diukur dari render
      // 1440 (paddingTop tiap section) — statis hanya fallback.
      const r59 = floorChecks.find((c) => c.id === 'R59');
      if (r59 && rendered?.viewport1440?.sections) {
        const pads = rendered.viewport1440.sections.map((s) => s.padTop).filter((p) => typeof p === 'number' && !Number.isNaN(p));
        if (pads.length) {
          const allSame = pads.every((p) => p === pads[0]);
          const under120 = pads.some((p) => p > 0 && p < 120);
          r59.status = (allSame || under120) ? 'fail' : 'pass';
          r59.detail = allSame
            ? `semua gap antar-section sama (${pads[0]}px) di render 1440`
            : under120
              ? `ada gap section ${Math.min(...pads.filter((p) => p > 0))}px (<120px) di render 1440`
              : `gap section bervariasi di render 1440 (${[...new Set(pads)].join('/')}px)`;
        }
      }
    } finally {
      if (page) { try { await page.context().close(); } catch { /* sudah tertutup */ } }
      if (owned) { try { await browser.close(); } catch { /* sudah tertutup */ } }
    }
  } catch (err) {
    console.error(`rendered audit tidak jalan (${err.message.split('\n')[0]}) — cek render jadi NOT_VERIFIED`);
  }

  const allChecks = [...floorChecks, ...reflexAfterWaiver, ...renderedChecks];
  // F16 is the roll-up: recompute AFTER the rendered F10 update, so a
  // hero that fails at 1280x800 also fails the roll-up.
  {
    const f16 = floorChecks.find((c) => c.id === 'F16');
    const floorFailNow = floorChecks.filter((c) => c.id !== 'F16' && c.status === 'fail').length;
    if (f16) {
      f16.status = floorFailNow === 0 ? 'pass' : 'fail';
      f16.detail = floorFailNow === 0
        ? 'semua Floor gate lolos'
        : `${floorFailNow} Floor FAIL terbuka — perbaiki dulu`;
    }
  }
  const counts = countByStatus(allChecks);
  const floorFailCount = floorChecks.filter((c) => c.status === 'fail').length;
  const reflexOpenCount = reflexAfterWaiver.filter((c) => c.status === 'fail').length;
  const critiqueBlocks = critique.provided ? critique.blocks : false;
  const verdict = floorFailCount === 0 && reflexOpenCount === 0 && !critiqueBlocks ? 'SHIP' : 'FIX';
  // Fase 18: Finish F1–F26 intake terstruktur (dijawab reviewer, tidak
  // blocking — lihat runFinishIntake). Tidak ada di allChecks.
  const finish = runFinishIntake(siteDir);

  const report = {
    tool: 'qa-hallmark.mjs',
    stage: 'D3',
    source: { repo: 'Nutlope/hallmark', version: '2.0.0', commit: '04977e15', license: 'MIT' },
    site: siteDir,
    verdict,
    floor: { fail: floorFailCount, total: floorChecks.length },
    reflex: { open: reflexOpenCount, total: reflexAfterWaiver.length, waived: applied.length, rejectedWaivers: rejected },
    critique: critique.provided
      ? { scores: critique.scores, weakest: critique.weakest, fix: critique.fix, below3: critique.below3, problems: critique.problems, blocks: critique.blocks }
      : { provided: false, note: 'pre-emit critique (P/H/E/S/R/V) belum diberikan — reviewer wajib menulisnya sebelum build (lihat docs/qa/review-procedure.md)' },
    fingerprint: { current: fp, comparedAgainst: fingerprintLog.slice(-3).map((e) => e.build ?? e.date) },
    rendered,
    counts,
    checks: allChecks,
    finish, // Fase 18: Finish F1–F26 intake terstruktur (dijawab, tidak blocking)
    finishReview: verdict === 'SHIP'
      ? 'ship — 0 Floor FAIL + 0 Reflex terbuka (finish review tetap ditulis reviewer di konteks segar; lihat docs/qa/review-procedure.md)'
      : 'fix/rebuild — ada Floor FAIL atau Reflex terbuka; finish review oleh reviewer di konteks segar harus menyebut kata pertama recapture/rebuild/fix/ship',
  };
  const outPath = writeReport(siteDir, 'hallmark.json', report);
  if (record) {
    const logPath = join(siteDir, 'qa', 'fingerprint-log.json');
    const log = [...fingerprintLog, { build: siteDir, date: new Date().toISOString(), fingerprint: fp }];
    writeFileSync(logPath, `${JSON.stringify(log.slice(-10), null, 2)}\n`);
    console.log(`Fingerprint dicatat di ${logPath}`);
  }
  console.log(`\nHALLMARK ${verdict} — Floor ${floorFailCount} FAIL / ${floorChecks.length} · Reflex terbuka ${reflexOpenCount} · waivers dipakai ${applied.length} · ditolak ${rejected.length} · Finish ${finish.provided ? `${finish.answered}/26 dijawab` : 'belum dijawab'}`);
  for (const c of allChecks.filter((x) => x.status === 'fail')) {
    console.log(`  FAIL ${c.id}: ${c.detail}`);
  }
  if (critique.provided && critique.blocks) {
    console.log(`  CRITIQUE BLOKIR: sumbu <3: ${critique.below3.join(', ') || '—'}; masalah: ${critique.problems.join('; ') || '—'}`);
  }
  console.log(`Report: ${outPath}`);
  process.exit(verdict === 'SHIP' ? 0 : 1);
}
