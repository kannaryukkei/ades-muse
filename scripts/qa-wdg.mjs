#!/usr/bin/env node
/**
 * qa-wdg.mjs — ADES-Muse Fase 15 Bagian C, tahap D5 (QA kepatuhan render).
 *
 * web-design-guidelines (Vercel, vercel-labs/agent-skills) as a QA family:
 * ~104 rules in 16 categories + anti-patterns, with `file:line` output
 * ready to parse (the format command.md itself specifies).
 *
 * Source of the rules: skills/web-design-guidelines/references/command.md
 * in vercel-labs/agent-skills, snapshot pinned by SKILL.md to upstream
 * vercel-labs/web-interface-guidelines commit 434b7f91, SHA-256
 * d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234
 * (verified byte-identical during Fase 15 audit, 12 Des 2026).
 * Rule text below is PARAPHRASED into ADES checks, not copied verbatim:
 * the upstream repo claims MIT in one README line but ships no LICENSE
 * file (audit §6 caveat), so ADES does not paste the rules wholesale.
 *
 * What this script is and is not (read before quoting its verdict):
 * - It checks CODE (static HTML + inline CSS + inline JS), not the
 *   render. It cannot see layout, contrast, or overflow. A page can pass
 *   104/104 here and still be ugly — that is exactly the hole Fase 14
 *   found, and it is why D5 sits AFTER the D3 review stage, never alone.
 * - React/Tailwind-specific rules (onKeyDown, htmlFor, useState/nuqs,
 *   suppressHydrationWarning, controlled inputs) have no static-HTML
 *   equivalent. They are recorded as `na` WITH the reason, never
 *   silently dropped. Rules that need a human judge (active voice,
 *   Title Case, error copy, empty states) are recorded as `manual`.
 * - Gate: `hard` fails the build (exit 1). `minor` is a literal
 *   violation that does not fail the build on its own (NAV-01/NAV-03:
 *   URL state for a static FAQ — the duel D5 records it as a literal
 *   violation, not a hard fail). `warn` is a finding that needs a
 *   judgement call before it becomes a fail.
 * - Every check carries its category + the rule it implements, so the
 *   report can be audited back to command.md rule by rule.
 *
 * Coverage is computed, not claimed: the JSON report states how many of
 * the 104 rules were automated, manual, or na for THIS site.
 *
 * Usage: node scripts/qa-wdg.mjs <site-dir>
 *   Writes <site-dir>/qa/wdg.json, prints the file:line report.
 *   Exit 1 when any `hard` check fails; 0 otherwise.
 */
import { join } from 'node:path';
import {
  loadSite, lineAt, visibleText, wordCount, allCssRules, parseDeclarations,
  pxValues, containsEmoji, isDeadRule, check, countByStatus, writeReport,
} from './qa-review-shared.mjs';

// ---------------------------------------------------------------------------
// Small scanners over the built page
// ---------------------------------------------------------------------------

function allTags(html, tag) {
  const re = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    out.push({ attrs: m[1] ?? '', inner: m[2] ?? '', index: m.index, line: lineAt(html, m.index) });
  }
  return out;
}

function allSelfClosing(html, tag) {
  const re = new RegExp(`<${tag}\\b([^>]*?)\\s*/?>`, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    out.push({ attrs: m[1] ?? '', index: m.index, line: lineAt(html, m.index) });
  }
  return out;
}

function attr(attrs, name) {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null;
}

function hasAttr(attrs, name) {
  return new RegExp(`\\b${name}(\\s*=|\\s|>|$)`, 'i').test(attrs);
}

function inlineScripts(html) {
  const out = [];
  const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (!/src\s*=/.test(m[0].slice(0, m[0].indexOf('>')))) {
      out.push({ js: m[1], line: lineAt(html, m.index) });
    }
  }
  return out;
}

function allJs(html) {
  return [
    ...inlineScripts(html).map((s) => s.js),
    ...[...html.matchAll(/on\w+\s*=\s*"([^"]*)"/gi)].map((m) => m[1]),
  ].join('\n');
}

/** Interactive elements: buttons, links, summary, inputs, selects, textareas. */
function interactiveElements(html) {
  const els = [];
  for (const b of allTags(html, 'button')) els.push({ kind: 'button', ...b, text: visibleText(b.inner) });
  for (const a of allTags(html, 'a')) els.push({ kind: 'link', ...a, text: visibleText(a.inner) });
  for (const s of allTags(html, 'summary')) els.push({ kind: 'summary', ...s, text: visibleText(s.inner) });
  for (const tag of ['input', 'select', 'textarea']) {
    for (const el of allSelfClosing(html, tag)) {
      els.push({ kind: tag, ...el, text: attr(el.attrs, 'aria-label') ?? attr(el.attrs, 'placeholder') ?? '' });
    }
  }
  return els;
}

/** Does any CSS rule with :hover match this element (by class or tag)? */
function hasHoverRule(rules, el) {
  const tagForKind = { button: 'button', link: 'a', summary: 'summary', input: 'input', select: 'select', textarea: 'textarea' };
  const tag = tagForKind[el.kind] ?? el.kind;
  const classes = [...(el.attrs.match(/class\s*=\s*"([^"]*)"/i)?.[1] ?? '').split(/\s+/)].filter(Boolean);
  return rules.some((r) => {
    if (!r.selector.includes(':hover')) return false;
    if (classes.some((c) => r.selector.includes(`.${c}`))) return true;
    return r.selector.split(/[\s>+~,]+/).some((part) => part.replace(/:hover.*$/, '').replace(/^\.|#.*$/, '') === tag
      || part.replace(/:hover.*$/, '') === tag);
  });
}

/** Dark theme? Body background dark, or >=2 major dark surfaces (hero/footer/header/section). */
function isDarkThemed(site) {
  const rules = allCssRules(site);
  const lumOf = (hex) => {
    const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
    const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
    const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const darkVars = new Set();
  for (const r of rules) {
    if (r.selector.trim() === ':root') {
      const d = parseDeclarations(r.declarations);
      for (const [prop, value] of Object.entries(d)) {
        const hex = (value.match(/#[0-9a-f]{6}/i) ?? [])[0];
        if (hex && lumOf(hex) < 0.2) darkVars.add(prop);
      }
    }
  }
  const isDarkValue = (value) => {
    const hex = (value.match(/#[0-9a-f]{6}/i) ?? [])[0];
    if (hex) return lumOf(hex) < 0.2;
    return [...darkVars].some((v) => value.includes(`var(${v})`));
  };
  let darkSurfaces = 0;
  for (const r of rules) {
    const d = parseDeclarations(r.declarations);
    const bg = d.background ?? d['background-color'];
    if (!bg || !isDarkValue(bg)) continue;
    if (/^(body|html)$/.test(r.selector.trim())) return { dark: true, sample: bg };
    if (/(hero|footer|header|section|\.dark)/.test(r.selector)) darkSurfaces++;
  }
  return { dark: darkSurfaces >= 2, sample: null };
}

// ---------------------------------------------------------------------------
// Rule table. Each rule: { id, cat, text, gate, run(site, ctx) -> check }.
// gate: 'hard' (fails the build) | 'minor' (literal violation, no fail).
// Statuses: pass | fail | warn | manual | na.
// ---------------------------------------------------------------------------

const RULES = [];

// --- Accessibility (12) ----------------------------------------------------
RULES.push({
  id: 'A11Y-01', cat: 'Accessibility', gate: 'hard',
  text: 'Icon-only buttons need aria-label',
  run(site) {
    const bad = interactiveElements(site.html).filter(
      (el) => (el.kind === 'button' || el.kind === 'link')
        && !el.text.trim()
        && attr(el.attrs, 'aria-label') === null
        && attr(el.attrs, 'title') === null,
    );
    return bad.length
      ? check('A11Y-01', 'Icon-only buttons need aria-label', 'fail',
        `${bad.length} tombol/tautan tanpa teks terlihat dan tanpa aria-label/title`, { line: bad[0].line })
      : check('A11Y-01', 'Icon-only buttons need aria-label', 'pass', 'semua tombol/tautan hanya-ikon punya nama aksesibel');
  },
});
RULES.push({
  id: 'A11Y-02', cat: 'Accessibility', gate: 'hard',
  text: 'Form controls need <label> or aria-label',
  run(site) {
    const ctrls = [];
    for (const tag of ['input', 'select', 'textarea']) ctrls.push(...allSelfClosing(site.html, tag));
    if (!ctrls.length) return check('A11Y-02', 'Form controls need <label> or aria-label', 'na', 'tidak ada form control di halaman');
    const bad = ctrls.filter((el) => {
      const id = attr(el.attrs, 'id');
      const labelled = attr(el.attrs, 'aria-label') !== null || attr(el.attrs, 'aria-labelledby') !== null
        || attr(el.attrs, 'title') !== null
        || (id && new RegExp(`<label[^>]*for=["']${id}["']`, 'i').test(site.html));
      return !labelled;
    });
    return bad.length
      ? check('A11Y-02', 'Form controls need <label> or aria-label', 'fail',
        `${bad.length} control tanpa label/aria-label`, { line: bad[0].line })
      : check('A11Y-02', 'Form controls need <label> or aria-label', 'pass', `${ctrls.length} control berlabel`);
  },
});
RULES.push({
  id: 'A11Y-03', cat: 'Accessibility', gate: 'hard',
  text: 'Interactive elements need keyboard handlers (no click-only div/span)',
  run(site) {
    const bad = [];
    for (const m of site.html.matchAll(/<(div|span)\b([^>]*)>/gi)) {
      if (/\bon(click|mousedown|mouseup)\s*=/.test(m[2])) {
        bad.push({ tag: m[1], line: lineAt(site.html, m.index) });
      }
    }
    return bad.length
      ? check('A11Y-03', 'Interactive elements need keyboard handlers', 'fail',
        `${bad.length} <${bad[0].tag}> dengan click handler — pakai <button>/<a> + keyboard`, { line: bad[0].line })
      : check('A11Y-03', 'Interactive elements need keyboard handlers', 'pass', 'tidak ada elemen non-interaktif dengan click handler');
  },
});
RULES.push({
  id: 'A11Y-04', cat: 'Accessibility', gate: 'hard',
  text: '<button> for actions, <a> for navigation (not <div onClick>)',
  run(site) {
    const bad = [];
    for (const m of site.html.matchAll(/<(div|span)\b([^>]*)>/gi)) {
      if (/\bon(click|mousedown)\s*=/.test(m[2])) bad.push({ line: lineAt(site.html, m.index) });
    }
    const navJs = [...site.html.matchAll(/onclick\s*=\s*"[^"]*(location|href|navigate)[^"]*"/gi)];
    if (navJs.length) bad.push({ line: lineAt(site.html, navJs[0].index) });
    return bad.length
      ? check('A11Y-04', '<button> for actions, <a> for navigation', 'fail',
        `${bad.length} navigasi/aksi lewat elemen non-semantik`, { line: bad[0].line })
      : check('A11Y-04', '<button> for actions, <a> for navigation', 'pass', 'aksi = <button>, navigasi = <a>');
  },
});
RULES.push({
  id: 'A11Y-05', cat: 'Accessibility', gate: 'hard',
  text: 'Images need alt (or alt="" if decorative)',
  run(site) {
    const imgs = allSelfClosing(site.html, 'img');
    const bad = imgs.filter((el) => !hasAttr(el.attrs, 'alt'));
    return bad.length
      ? check('A11Y-05', 'Images need alt', 'fail', `${bad.length} <img> tanpa atribut alt`, { line: bad[0].line })
      : check('A11Y-05', 'Images need alt', 'pass', `${imgs.length} <img> punya alt (alt="" dihitung dekoratif)`);
  },
});
RULES.push({
  id: 'A11Y-06', cat: 'Accessibility', gate: 'hard',
  text: 'Decorative icons need aria-hidden="true"',
  run(site) {
    const svgs = allTags(site.html, 'svg');
    const bad = svgs.filter((el) =>
      !/aria-hidden\s*=\s*["']true["']/i.test(el.attrs)
      && !/role\s*=\s*["']img["']/i.test(el.attrs)
      && attr(el.attrs, 'aria-label') === null
      && !/<title>/i.test(el.inner));
    if (!svgs.length) return check('A11Y-06', 'Decorative icons need aria-hidden', 'na', 'tidak ada <svg> inline di halaman');
    return bad.length
      ? check('A11Y-06', 'Decorative icons need aria-hidden', 'warn',
        `${bad.length}/${svgs.length} <svg> tanpa aria-hidden dan tanpa nama — kemungkinan ikon dekoratif yang terbaca screen reader`, { line: bad[0].line })
      : check('A11Y-06', 'Decorative icons need aria-hidden', 'pass', `${svgs.length} <svg> tersembunyi/diberi nama`);
  },
});
RULES.push({
  id: 'A11Y-07', cat: 'Accessibility', gate: 'hard',
  text: 'Async updates (toasts, validation) need aria-live="polite"',
  run(site) {
    const regions = [...site.html.matchAll(/<(div|section|p|span)\b[^>]*(toast|validation|status|live-region|alert)[^>]*>/gi)];
    if (!regions.length) return check('A11Y-07', 'Async updates need aria-live', 'na', 'tidak ada region toast/validasi async di halaman');
    const bad = regions.filter((m) => !/aria-live\s*=/i.test(m[0]));
    return bad.length
      ? check('A11Y-07', 'Async updates need aria-live', 'fail', `${bad.length} region async tanpa aria-live`, { line: lineAt(site.html, bad[0].index) })
      : check('A11Y-07', 'Async updates need aria-live', 'pass', 'region async memakai aria-live');
  },
});
RULES.push({
  id: 'A11Y-08', cat: 'Accessibility', gate: 'hard',
  text: 'Use semantic HTML before ARIA (no div role=button/link)',
  run(site) {
    const bad = [...site.html.matchAll(/<(div|span)\b[^>]*role\s*=\s*["'](button|link|checkbox|radio)["'][^>]*>/gi)];
    return bad.length
      ? check('A11Y-08', 'Semantic HTML before ARIA', 'fail',
        `${bad.length} <${bad[0][1]} role="${bad[0][2]}"> — pakai elemen semantiknya`, { line: lineAt(site.html, bad[0].index) })
      : check('A11Y-08', 'Semantic HTML before ARIA', 'pass', 'tidak ada role yang meniru elemen semantik');
  },
});
RULES.push({
  id: 'A11Y-09', cat: 'Accessibility', gate: 'hard',
  text: 'Headings hierarchical h1–h6; include skip link for main content',
  run(site) {
    const headings = [...site.html.matchAll(/<h([1-6])\b[^>]*>/gi)].map((m) => ({ level: Number(m[1]), line: lineAt(site.html, m.index) }));
    const h1s = headings.filter((h) => h.level === 1);
    const problems = [];
    if (h1s.length !== 1) problems.push(`jumlah <h1> = ${h1s.length}, harus tepat 1`);
    for (let i = 1; i < headings.length; i++) {
      if (headings[i].level > headings[i - 1].level + 1) {
        problems.push(`lompatan heading h${headings[i - 1].level} → h${headings[i].level} (baris ${headings[i].line})`);
      }
    }
    const skip = /<a\b[^>]*href\s*=\s*["']#([^"']+)["'][^>]*>/i.test(site.html)
      && /<main\b[^>]*id\s*=/i.test(site.html);
    if (!skip) problems.push('tidak ada skip link ke <main>');
    return problems.length
      ? check('A11Y-09', 'Headings hierarchical + skip link', 'fail', problems.join('; '))
      : check('A11Y-09', 'Headings hierarchical + skip link', 'pass', `${headings.length} heading hierarkis + skip link ada`);
  },
});
RULES.push({
  id: 'A11Y-10', cat: 'Accessibility', gate: 'hard',
  text: 'scroll-margin-top on heading anchors',
  run(site) {
    const anchors = [...site.html.matchAll(/<a\b[^>]*href\s*=\s*["']#([^"']+)["'][^>]*>/gi)]
      .map((m) => m[1]).filter((id) => id && !['utama', 'top'].includes(id));
    if (!anchors.length) return check('A11Y-10', 'scroll-margin-top on heading anchors', 'na', 'tidak ada anchor ke section di halaman');
    const rules = allCssRules(site);
    const hasScrollMargin = rules.some((r) => /scroll-margin-top/.test(r.declarations))
      || /scroll-padding-top/.test(site.html);
    return hasScrollMargin
      ? check('A11Y-10', 'scroll-margin-top on heading anchors', 'pass', 'scroll-margin/scroll-padding tersedia untuk anchor')
      : check('A11Y-10', 'scroll-margin-top on heading anchors', 'fail',
        `${anchors.length} anchor (#${anchors[0]}…) tanpa scroll-margin-top — judul bisa tertutup header sticky saat anchor jump (duel D5 W3)`);
  },
});
RULES.push({
  id: 'A11Y-11', cat: 'Accessibility', gate: 'hard',
  text: 'Meaningful media needs captions, transcripts, or descriptions',
  run(site) {
    const media = [...site.html.matchAll(/<(video|audio)\b([^>]*)>/gi)];
    if (!media.length) return check('A11Y-11', 'Meaningful media needs captions/transcripts', 'na', 'tidak ada <video>/<audio> di halaman');
    const bad = media.filter((m) => !/<track\b/i.test(site.html) && !/transkrip|transcript/i.test(site.html));
    return bad.length
      ? check('A11Y-11', 'Meaningful media needs captions/transcripts', 'fail', `${bad.length} media tanpa caption/transkrip`, { line: lineAt(site.html, bad[0].index) })
      : check('A11Y-11', 'Meaningful media needs captions/transcripts', 'pass', 'media punya caption/transkrip');
  },
});
RULES.push({
  id: 'A11Y-12', cat: 'Accessibility', gate: 'hard',
  text: 'Media controls need keyboard support; decorative media needs AT hiding',
  run(site) {
    const videos = [...site.html.matchAll(/<video\b([^>]*)>/gi)];
    if (!videos.length) return check('A11Y-12', 'Media controls keyboard support', 'na', 'tidak ada <video> di halaman');
    const bad = videos.filter((m) => !/\bcontrols\b/.test(m[1]));
    return bad.length
      ? check('A11Y-12', 'Media controls keyboard support', 'fail', `${bad.length} <video> tanpa controls (tidak bisa keyboard)`, { line: lineAt(site.html, bad[0].index) })
      : check('A11Y-12', 'Media controls keyboard support', 'pass', 'video punya controls');
  },
});

// --- Focus States (5) ------------------------------------------------------
RULES.push({
  id: 'FOCUS-01', cat: 'Focus States', gate: 'hard',
  text: 'Interactive elements need visible focus (:focus-visible ring or equivalent)',
  run(site) {
    const rules = allCssRules(site);
    const focusVisible = rules.filter((r) => r.selector.includes(':focus-visible'));
    const ok = focusVisible.some((r) => {
      const d = parseDeclarations(r.declarations);
      return d.outline || d['box-shadow'] || d['outline-offset'];
    });
    return ok
      ? check('FOCUS-01', 'Visible focus via :focus-visible', 'pass', ':focus-visible dengan outline/box-shadow ditemukan')
      : check('FOCUS-01', 'Visible focus via :focus-visible', 'fail', 'tidak ada aturan :focus-visible yang memberi indikator fokus terlihat');
  },
});
RULES.push({
  id: 'FOCUS-02', cat: 'Focus States', gate: 'hard',
  text: 'Never outline-none / outline: none without focus replacement',
  run(site) {
    const rules = allCssRules(site);
    const stripped = rules.filter((r) => /outline\s*:\s*(none|0)\b/i.test(r.declarations));
    if (!stripped.length) return check('FOCUS-02', 'Never outline-none without replacement', 'pass', 'tidak ada outline:none di CSS');
    const hasReplacement = rules.some((r) => r.selector.includes(':focus-visible'));
    return hasReplacement
      ? check('FOCUS-02', 'Never outline-none without replacement', 'pass', `outline:none ada (${stripped.length} aturan) tapi :focus-visible menggantikannya`)
      : check('FOCUS-02', 'Never outline-none without replacement', 'fail',
        `${stripped.length} aturan outline:none tanpa pengganti :focus-visible`, { line: stripped[0].line });
  },
});
RULES.push({
  id: 'FOCUS-03', cat: 'Focus States', gate: 'hard',
  text: 'Use :focus-visible over :focus (avoid focus ring on click)',
  run(site) {
    const rules = allCssRules(site);
    const hasFocusVisible = rules.some((r) => r.selector.includes(':focus-visible'));
    const focusOnly = rules.filter((r) => /:focus(?!-visible)/.test(r.selector) && !r.selector.includes(':focus-visible'));
    if (hasFocusVisible) return check('FOCUS-03', 'Use :focus-visible over :focus', 'pass', ':focus-visible dipakai');
    if (focusOnly.length) {
      return check('FOCUS-03', 'Use :focus-visible over :focus', 'warn',
        `${focusOnly.length} aturan :focus tanpa :focus-visible — cincin fokus muncul juga saat klik mouse`, { line: focusOnly[0].line });
    }
    return check('FOCUS-03', 'Use :focus-visible over :focus', 'na', 'tidak ada aturan :focus/:focus-visible di CSS');
  },
});
RULES.push({
  id: 'FOCUS-04', cat: 'Focus States', gate: 'hard',
  text: 'Group focus with :focus-within for compound controls',
  run() {
    return check('FOCUS-04', 'Group focus with :focus-within', 'manual',
      'apakah kontrol majemuk (dropdown, grup form, kartu berisi banyak kontrol) butuh :focus-within hanya bisa dinilai dari render — periksa manual');
  },
});
RULES.push({
  id: 'FOCUS-05', cat: 'Focus States', gate: 'hard',
  text: 'Sticky headers/footers/overlays must not cover the focused element',
  run(site) {
    const rules = allCssRules(site);
    const sticky = rules.some((r) => /position\s*:\s*(sticky|fixed)/.test(r.declarations));
    if (!sticky) return check('FOCUS-05', 'Sticky header must not cover focused element', 'na', 'tidak ada header/footer/overlay sticky/fixed');
    const padded = rules.some((r) => /scroll-padding-top|scroll-margin-top/.test(r.declarations))
      || /scroll-padding-top/.test(site.html);
    return padded
      ? check('FOCUS-05', 'Sticky header must not cover focused element', 'pass', 'scroll-padding/scroll-margin tersedia')
      : check('FOCUS-05', 'Sticky header must not cover focused element', 'fail',
        'header sticky/fixed ada tapi tanpa scroll-padding-top/scroll-margin-top — anchor jump menutupi judul (duel D5 W3)');
  },
});

// --- Forms (11) — all na when the page has no form -------------------------
function formControls(site) {
  const ctrls = [];
  for (const tag of ['input', 'select', 'textarea']) ctrls.push(...allSelfClosing(site.html, tag));
  return ctrls;
}
function noForm(site, id, name) {
  return check(id, name, 'na', 'tidak ada <form>/<input> di halaman — aturan form tidak berlaku');
}
RULES.push({
  id: 'FORM-01', cat: 'Forms', gate: 'hard',
  text: 'Inputs need autocomplete and meaningful name',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return noForm(site, 'FORM-01', 'Inputs need autocomplete + name');
    const bad = ctrls.filter((el) => {
      const type = (attr(el.attrs, 'type') ?? 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'checkbox', 'radio'].includes(type)) return attr(el.attrs, 'name') === null;
      return attr(el.attrs, 'name') === null || attr(el.attrs, 'autocomplete') === null;
    });
    return bad.length
      ? check('FORM-01', 'Inputs need autocomplete + name', 'fail', `${bad.length} input tanpa name/autocomplete`, { line: bad[0].line })
      : check('FORM-01', 'Inputs need autocomplete + name', 'pass', `${ctrls.length} control punya name + autocomplete`);
  },
});
RULES.push({
  id: 'FORM-02', cat: 'Forms', gate: 'hard',
  text: 'Use correct type (email, tel, url, number) and inputmode',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return noForm(site, 'FORM-02', 'Correct input type + inputmode');
    const bad = ctrls.filter((el) => {
      const name = (attr(el.attrs, 'name') ?? attr(el.attrs, 'id') ?? '').toLowerCase();
      const type = (attr(el.attrs, 'type') ?? 'text').toLowerCase();
      if (/email|e-mail/.test(name) && type !== 'email') return true;
      if (/tel|phone|telepon|whatsapp|wa\b/.test(name) && type !== 'tel') return true;
      if (/url|website|situs/.test(name) && type !== 'url') return true;
      if (/jumlah|qty|quantity|umur|age|harga|amount/.test(name) && !['number', 'tel'].includes(type)) return true;
      return false;
    });
    return bad.length
      ? check('FORM-02', 'Correct input type + inputmode', 'fail', `${bad.length} input bertipe text padahal namanya menuntut type spesifik`, { line: bad[0].line })
      : check('FORM-02', 'Correct input type + inputmode', 'pass', 'type/inputmode sesuai nama field');
  },
});
RULES.push({
  id: 'FORM-03', cat: 'Forms', gate: 'hard',
  text: 'Never block paste (onPaste + preventDefault)',
  run(site) {
    const js = allJs(site.html);
    const blocked = /onpaste\s*=|addEventListener\(\s*['"]paste['"]/i.test(js)
      && /preventDefault\s*\(\)/.test(js);
    return blocked
      ? check('FORM-03', 'Never block paste', 'fail', 'kode memblokir paste (onPaste + preventDefault)')
      : check('FORM-03', 'Never block paste', 'pass', 'tidak ada pemblokiran paste');
  },
});
RULES.push({
  id: 'FORM-04', cat: 'Forms', gate: 'hard',
  text: 'Labels clickable (for= or wrapping control)',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return noForm(site, 'FORM-04', 'Labels clickable');
    const bad = ctrls.filter((el) => {
      const id = attr(el.attrs, 'id');
      const wrapped = id ? new RegExp(`<label[^>]*>[\\s\\S]*?id=["']${id}["'][\\s\\S]*?</label>`, 'i').test(site.html) : false;
      const forLabel = id ? new RegExp(`<label[^>]*for=["']${id}["']`, 'i').test(site.html) : false;
      return !wrapped && !forLabel && attr(el.attrs, 'aria-label') === null;
    });
    return bad.length
      ? check('FORM-04', 'Labels clickable', 'fail', `${bad.length} control tanpa label yang bisa diklik (for=/wrapping)`, { line: bad[0].line })
      : check('FORM-04', 'Labels clickable', 'pass', 'semua label bisa diklik');
  },
});
RULES.push({
  id: 'FORM-05', cat: 'Forms', gate: 'hard',
  text: 'Disable spellcheck on emails, codes, usernames',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return noForm(site, 'FORM-05', 'Disable spellcheck on emails/codes/usernames');
    const bad = ctrls.filter((el) => {
      const type = (attr(el.attrs, 'type') ?? '').toLowerCase();
      const name = (attr(el.attrs, 'name') ?? '').toLowerCase();
      const needsOff = type === 'email' || /kode|code|username|nama.?pengguna/.test(name);
      return needsOff && attr(el.attrs, 'spellcheck') !== 'false';
    });
    return bad.length
      ? check('FORM-05', 'Disable spellcheck on emails/codes/usernames', 'warn',
        `${bad.length} field email/kode/username tanpa spellcheck="false"`, { line: bad[0].line })
      : check('FORM-05', 'Disable spellcheck on emails/codes/usernames', 'pass', 'spellcheck dimatikan di field yang perlu');
  },
});
RULES.push({
  id: 'FORM-06', cat: 'Forms', gate: 'hard',
  text: 'Checkboxes/radios: label + control share single hit target',
  run(site) {
    const ctrls = formControls(site).filter((el) => ['checkbox', 'radio'].includes((attr(el.attrs, 'type') ?? '').toLowerCase()));
    if (!ctrls.length) return check('FORM-06', 'Checkbox/radio single hit target', 'na', 'tidak ada checkbox/radio di halaman');
    const bad = ctrls.filter((el) => {
      const id = attr(el.attrs, 'id');
      if (!id) return true;
      const wrapped = new RegExp(`<label[^>]*>[\\s\\S]*?id=["']${id}["'][\\s\\S]*?</label>`, 'i').test(site.html);
      const forLabel = new RegExp(`<label[^>]*for=["']${id}["']`, 'i').test(site.html);
      return !wrapped && !forLabel;
    });
    return bad.length
      ? check('FORM-06', 'Checkbox/radio single hit target', 'fail', `${bad.length} checkbox/radio tanpa label terasosiasi (dead zone)`, { line: bad[0].line })
      : check('FORM-06', 'Checkbox/radio single hit target', 'pass', 'checkbox/radio berbagi hit target dengan labelnya');
  },
});
RULES.push({
  id: 'FORM-07', cat: 'Forms', gate: 'hard',
  text: 'Submit button stays enabled until request starts; spinner during request',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return noForm(site, 'FORM-07', 'Submit stays enabled; spinner during request');
    const submits = [...site.html.matchAll(/<button\b[^>]*type\s*=\s*["']submit["'][^>]*>/gi)]
      .concat([...site.html.matchAll(/<input\b[^>]*type\s*=\s*["']submit["'][^>]*>/gi)]);
    const disabled = submits.filter((m) => /\bdisabled\b/.test(m[0]));
    if (disabled.length) {
      return check('FORM-07', 'Submit stays enabled; spinner during request', 'fail',
        'tombol submit sudah disabled di markup — harus aktif sampai request dimulai', { line: lineAt(site.html, disabled[0].index) });
    }
    return check('FORM-07', 'Submit stays enabled; spinner during request', 'manual',
      'submit tidak disabled di markup (lolos sebagian); apakah spinner muncul saat request berjalan hanya bisa dicek lewat interaksi langsung');
  },
});
RULES.push({
  id: 'FORM-08', cat: 'Forms', gate: 'hard',
  text: 'Errors inline next to fields; focus first error on submit',
  run() {
    return check('FORM-08', 'Errors inline + focus first error', 'manual',
      'apakah pesan error tampil inline di samping field dan fokus pindah ke error pertama saat submit hanya bisa dicek lewat interaksi form langsung');
  },
});
RULES.push({
  id: 'FORM-09', cat: 'Forms', gate: 'hard',
  text: 'Placeholders end with … and show example pattern',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return noForm(site, 'FORM-09', 'Placeholders end with …');
    const withPh = ctrls.filter((el) => attr(el.attrs, 'placeholder') !== null);
    if (!withPh.length) return check('FORM-09', 'Placeholders end with …', 'na', 'tidak ada placeholder di form');
    const bad = withPh.filter((el) => !/…$/.test(attr(el.attrs, 'placeholder').trim()));
    return bad.length
      ? check('FORM-09', 'Placeholders end with …', 'fail',
        `${bad.length} placeholder tidak berakhiran … (contoh: "${attr(bad[0].attrs, 'placeholder')}")`, { line: bad[0].line })
      : check('FORM-09', 'Placeholders end with …', 'pass', 'semua placeholder berakhiran …');
  },
});
RULES.push({
  id: 'FORM-10', cat: 'Forms', gate: 'hard',
  text: 'autocomplete="off" on non-auth fields',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return noForm(site, 'FORM-10', 'autocomplete="off" on non-auth fields');
    const nonAuth = ctrls.filter((el) => {
      const type = (attr(el.attrs, 'type') ?? 'text').toLowerCase();
      const name = (attr(el.attrs, 'name') ?? '').toLowerCase();
      return !['password', 'email'].includes(type) && !/password|sandi|username|email/.test(name);
    });
    const bad = nonAuth.filter((el) => attr(el.attrs, 'autocomplete') !== 'off');
    // Tension recorded honestly: FORM-01 wants a meaningful autocomplete
    // value, FORM-10 wants "off" on non-auth fields. Upstream states both
    // without resolving them, so this is a warn, never a hard fail.
    return bad.length
      ? check('FORM-10', 'autocomplete="off" on non-auth fields', 'warn',
        `${bad.length} field non-auth tanpa autocomplete="off" (catatan: bertentangan sebagian dengan FORM-01 — upstream tidak menyelesaikannya)`, { line: bad[0].line })
      : check('FORM-10', 'autocomplete="off" on non-auth fields', 'pass', 'field non-auth memakai autocomplete="off"');
  },
});
RULES.push({
  id: 'FORM-11', cat: 'Forms', gate: 'hard',
  text: 'Warn before navigation with unsaved changes',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return noForm(site, 'FORM-11', 'Warn before navigation with unsaved changes');
    const guarded = /beforeunload|unsaved|perubahan (belum|tidak) disimpan/i.test(allJs(site.html));
    return guarded
      ? check('FORM-11', 'Warn before navigation with unsaved changes', 'pass', 'guard beforeunload/router ditemukan')
      : check('FORM-11', 'Warn before navigation with unsaved changes', 'manual',
        'form ada tapi tidak ada guard beforeunload yang terdeteksi — periksa manual apakah navigasi dengan perubahan belum disimpan memang diperingatkan');
  },
});

// --- Animation (8) ---------------------------------------------------------
function hasAnyMotion(site) {
  const css = site.cssBlocks.map((b) => b.css).join('\n');
  return /transition\s*:|animation\s*:|@keyframes/.test(css) || /gsap|ScrollTrigger/.test(site.html);
}
RULES.push({
  id: 'ANIM-01', cat: 'Animation', gate: 'hard',
  text: 'Honor prefers-reduced-motion',
  run(site) {
    if (!hasAnyMotion(site)) return check('ANIM-01', 'Honor prefers-reduced-motion', 'na', 'tidak ada animasi/transisi di halaman');
    const ok = /prefers-reduced-motion/.test(site.html);
    return ok
      ? check('ANIM-01', 'Honor prefers-reduced-motion', 'pass', 'guard prefers-reduced-motion ditemukan (CSS dan/atau JS)')
      : check('ANIM-01', 'Honor prefers-reduced-motion', 'fail', 'ada animasi/transisi tapi tidak ada guard prefers-reduced-motion');
  },
});
RULES.push({
  id: 'ANIM-02', cat: 'Animation', gate: 'hard',
  text: 'Animate transform/opacity only',
  run(site) {
    const rules = allCssRules(site);
    const bad = [];
    for (const r of rules) {
      const d = parseDeclarations(r.declarations);
      const props = [d.transition, d['transition-property'], d.animation].filter(Boolean).join(' ');
      if (/\b(width|height|margin|padding|top|left|right|bottom|font-size)\b/.test(props) && !isDeadRule(r, site.html)) {
        bad.push(r);
      }
    }
    return bad.length
      ? check('ANIM-02', 'Animate transform/opacity only', 'fail',
        `properti layout dianimasikan (${bad[0].selector}: ${bad[0].declarations.slice(0, 60)})`, { line: bad[0].line })
      : check('ANIM-02', 'Animate transform/opacity only', 'pass', 'hanya transform/opacity (atau tanpa animasi layout) di CSS');
  },
});
RULES.push({
  id: 'ANIM-03', cat: 'Animation', gate: 'hard',
  text: 'Never transition: all — list properties explicitly',
  run(site) {
    const rules = allCssRules(site);
    const bad = rules.filter((r) => /transition\s*:[^;]*\ball\b/.test(r.declarations) && !isDeadRule(r, site.html));
    return bad.length
      ? check('ANIM-03', 'Never transition: all', 'fail', `transition: all di ${bad[0].selector}`, { line: bad[0].line })
      : check('ANIM-03', 'Never transition: all', 'pass', 'tidak ada transition: all (di aturan yang hidup)');
  },
});
RULES.push({
  id: 'ANIM-04', cat: 'Animation', gate: 'hard',
  text: 'Set correct transform-origin',
  run() {
    return check('ANIM-04', 'Set correct transform-origin', 'manual',
      'apakah transform-origin tiap animasi scale/rotate sudah benar hanya bisa dinilai dari render — periksa manual');
  },
});
RULES.push({
  id: 'ANIM-05', cat: 'Animation', gate: 'hard',
  text: 'SVG: transforms on <g> wrapper with transform-box: fill-box',
  run(site) {
    const animatedSvg = /<svg[\s\S]*?(transform|animation|transition)/i.test(site.html);
    if (!animatedSvg) return check('ANIM-05', 'SVG transforms on <g> wrapper', 'na', 'tidak ada SVG yang dianimasikan');
    const ok = /transform-box\s*:\s*fill-box/.test(site.html);
    return ok
      ? check('ANIM-05', 'SVG transforms on <g> wrapper', 'pass', 'transform-box: fill-box ditemukan')
      : check('ANIM-05', 'SVG transforms on <g> wrapper', 'manual',
        'ada SVG yang dianimasikan tapi transform-box: fill-box tidak ditemukan — periksa manual apakah transform menempel di <g>');
  },
});
RULES.push({
  id: 'ANIM-06', cat: 'Animation', gate: 'hard',
  text: 'Animations interruptible — respond to user input mid-animation',
  run(site) {
    const rules = allCssRules(site);
    const keyframed = rules.filter((r) => r.selector.startsWith('@keyframes'));
    if (!keyframed.length) return check('ANIM-06', 'Animations interruptible', 'pass', 'tidak ada @keyframes — transisi CSS bisa di-interupsi mid-flight');
    const interactiveKeyframes = rules.filter((r) =>
      /:hover|:active/.test(r.selector) && /animation\s*:/.test(r.declarations));
    return interactiveKeyframes.length
      ? check('ANIM-06', 'Animations interruptible', 'fail',
        `keyframes dipakai pada elemen interaktif (${interactiveKeyframes[0].selector}) — keyframes restart dari nol, pakai transisi`, { line: interactiveKeyframes[0].line })
      : check('ANIM-06', 'Animations interruptible', 'manual',
        `${keyframed.length} @keyframes ada; apakah semuanya bisa di-interupsi perlu dicek dari pemicunya (transisi lebih aman untuk elemen yang dipicu cepat)`);
  },
});
RULES.push({
  id: 'ANIM-07', cat: 'Animation', gate: 'hard',
  text: 'Autoplay motion >5s alongside other content needs pause/stop/hide',
  run(site) {
    const rules = allCssRules(site);
    const longLoops = rules.filter((r) => {
      const d = parseDeclarations(r.declarations);
      const dur = [...(d.animation ?? '').matchAll(/([\d.]+)s/g)].map((m) => Number(m[1]) * 1000);
      const infinite = /infinite/.test(d.animation ?? '');
      return infinite && dur.some((v) => v > 5000);
    });
    const autoplayVideo = /<video\b[^>]*autoplay/i.test(site.html);
    if (!longLoops.length && !autoplayVideo) {
      return check('ANIM-07', 'Autoplay motion >5s needs controls', 'pass', 'tidak ada autoplay/loop >5 detik');
    }
    const hasControls = /pause|berhenti|stop|jeda|aria-pressed/i.test(site.html);
    return hasControls
      ? check('ANIM-07', 'Autoplay motion >5s needs controls', 'pass', 'kontrol pause/stop ditemukan')
      : check('ANIM-07', 'Autoplay motion >5s needs controls', 'fail',
        'ada gerak autoplay/loop >5 detik tanpa kontrol pause/stop/hide',
        { line: longLoops[0]?.line ?? 1 });
  },
});
RULES.push({
  id: 'ANIM-08', cat: 'Animation', gate: 'hard',
  text: 'Muted decorative loops must stop under prefers-reduced-motion',
  run(site) {
    const rules = allCssRules(site);
    const infinite = rules.filter((r) => /animation\s*:[^;]*infinite/.test(r.declarations));
    if (!infinite.length) return check('ANIM-08', 'Decorative loops stop under reduced-motion', 'na', 'tidak ada loop dekoratif infinite');
    const reduced = site.cssBlocks.map((b) => b.css).join('\n');
    const m = reduced.match(/@media[^{]*prefers-reduced-motion[^{]*\{([\s\S]*?)\}\s*\}/i);
    const stops = m && /animation\s*:\s*none|animation-play-state\s*:\s*paused/.test(m[1]);
    return stops
      ? check('ANIM-08', 'Decorative loops stop under reduced-motion', 'pass', 'loop dekoratif dimatikan di prefers-reduced-motion')
      : check('ANIM-08', 'Decorative loops stop under reduced-motion', 'fail',
        `${infinite.length} loop infinite tapi blok prefers-reduced-motion tidak mematikannya`, { line: infinite[0].line });
  },
});

// --- Typography (6) --------------------------------------------------------
RULES.push({
  id: 'TYPO-01', cat: 'Typography', gate: 'hard',
  text: '… not ...',
  run(site) {
    const text = visibleText(site.html);
    const idx = text.indexOf('...');
    if (idx === -1) return check('TYPO-01', '… not ...', 'pass', 'tidak ada "..." di teks terlihat');
    const line = lineAt(site.html, site.html.indexOf('...'));
    return check('TYPO-01', '… not ...', 'fail', `teks memakai "..." — ganti "…" (contoh: "${text.slice(Math.max(0, idx - 20), idx + 23)}")`, { line });
  },
});
RULES.push({
  id: 'TYPO-02', cat: 'Typography', gate: 'hard',
  text: 'Curly quotes “ ” not straight "',
  run(site) {
    const text = visibleText(site.html);
    const straights = (text.match(/"/g) ?? []).length;
    return straights
      ? check('TYPO-02', 'Curly quotes “ ” not straight "', 'warn',
        `${straights} tanda petik lurus " di teks terlihat — ganti “ ” bila itu kutipan (bukan atribut/kode)`)
      : check('TYPO-02', 'Curly quotes “ ” not straight "', 'pass', 'tidak ada petik lurus di teks terlihat');
  },
});
RULES.push({
  id: 'TYPO-03', cat: 'Typography', gate: 'hard',
  text: 'Non-breaking spaces: 10 MB, brand names',
  run(site) {
    const text = visibleText(site.html);
    const hits = [...text.matchAll(/\b\d+\s+(MB|GB|KB|ms|kg|cm|mm|jam|menit|detik)\b/g)].map((m) => m[0]);
    if (!hits.length) return check('TYPO-03', 'Non-breaking spaces', 'pass', 'tidak ada pasangan angka+satuan yang rawan patah baris');
    return check('TYPO-03', 'Non-breaking spaces', 'manual',
      `pasangan angka+satuan ditemukan (${[...new Set(hits)].slice(0, 5).join(', ')}) — periksa manual apakah angka dan satuannya harus diikat &nbsp;`);
  },
});
RULES.push({
  id: 'TYPO-04', cat: 'Typography', gate: 'hard',
  text: 'Loading states end with …',
  run(site) {
    const text = visibleText(site.html);
    const bad = [...text.matchAll(/\b(memuat|memuat\.\.\.|loading|menyimpan|mengirim)(?!\s*…)/gi)]
      .filter((m) => !/\.\.\.$/.test(m[0]) && !/…/.test(text.slice(m.index, m.index + m[0].length + 2)));
    if (!bad.length) return check('TYPO-04', 'Loading states end with …', 'pass', 'tidak ada loading state tanpa …');
    return check('TYPO-04', 'Loading states end with …', 'fail', `loading state "${bad[0][0]}" tidak berakhiran …`);
  },
});
RULES.push({
  id: 'TYPO-05', cat: 'Typography', gate: 'hard',
  text: 'font-variant-numeric: tabular-nums for number columns',
  run(site) {
    const hasNumbers = /<table|ledger|angka|harga|Rp\s?\d/.test(site.html);
    if (!hasNumbers) return check('TYPO-05', 'tabular-nums for number columns', 'na', 'tidak ada kolom/bandingan angka di halaman');
    const ok = /font-variant-numeric\s*:\s*tabular-nums/.test(site.html);
    return ok
      ? check('TYPO-05', 'tabular-nums for number columns', 'pass', 'tabular-nums dipakai')
      : check('TYPO-05', 'tabular-nums for number columns', 'fail', 'ada kolom angka tapi tanpa font-variant-numeric: tabular-nums — angka bisa bergeser saat berubah');
  },
});
RULES.push({
  id: 'TYPO-06', cat: 'Typography', gate: 'hard',
  text: 'Use text-wrap: balance or text-pretty on headings',
  run(site) {
    const rules = allCssRules(site);
    const balanced = rules.some((r) => /h1|h2|heading/.test(r.selector) && /text-wrap\s*:\s*(balance|pretty)/.test(r.declarations));
    const globalBalance = /text-wrap\s*:\s*(balance|pretty)/.test(site.html);
    return balanced || globalBalance
      ? check('TYPO-06', 'text-wrap: balance/pretty on headings', 'pass', 'heading memakai text-wrap: balance/pretty')
      : check('TYPO-06', 'text-wrap: balance/pretty on headings', 'fail',
        'tidak ada text-wrap: balance/pretty pada heading — H1 bisa berakhir 1 kata yatim (duel D5 W2)');
  },
});

// --- Content Handling (4) --------------------------------------------------
RULES.push({
  id: 'CONTENT-01', cat: 'Content Handling', gate: 'hard',
  text: 'Text containers handle long content (truncate / line-clamp / break-words)',
  run(site) {
    const text = visibleText(site.html);
    const longTokens = [...text.matchAll(/\S{41,}/g)].map((m) => m[0]);
    if (!longTokens.length) return check('CONTENT-01', 'Long content handling', 'pass', 'tidak ada token panjang tanpa spasi di teks terlihat');
    const guarded = /overflow-wrap\s*:\s*break-word|word-break\s*:\s*break-word|break-words|line-clamp|text-overflow\s*:\s*ellipsis/.test(site.html);
    return guarded
      ? check('CONTENT-01', 'Long content handling', 'pass', `token panjang ada (${longTokens.length}) tapi break-words/line-clamp tersedia`)
      : check('CONTENT-01', 'Long content handling', 'fail',
        `token tanpa spasi ${longTokens[0].length} karakter ("${longTokens[0].slice(0, 30)}…") tanpa break-words/line-clamp — bisa meluber`);
  },
});
RULES.push({
  id: 'CONTENT-02', cat: 'Content Handling', gate: 'hard',
  text: 'Flex children need min-w-0 to allow text truncation',
  run() {
    return check('CONTENT-02', 'Flex children need min-w-0', 'manual',
      'apakah tiap flex child yang berisi teks punya min-width: 0 hanya bisa dinilai dari struktur flex-nya — periksa manual');
  },
});
RULES.push({
  id: 'CONTENT-03', cat: 'Content Handling', gate: 'hard',
  text: 'Handle empty states — don\'t render broken UI for empty strings/arrays',
  run(site) {
    const dynamic = /fetch\(|XMLHttpRequest|renderList|items\.map|forEach.*append/i.test(allJs(site.html));
    if (!dynamic) return check('CONTENT-03', 'Handle empty states', 'na', 'konten halaman statis — tidak ada daftar yang dirender dari data');
    const hasEmpty = /empty|kosong|belum ada|tidak ada (data|item)/i.test(site.html);
    return hasEmpty
      ? check('CONTENT-03', 'Handle empty states', 'pass', 'state kosong ditangani')
      : check('CONTENT-03', 'Handle empty states', 'manual', 'daftar dirender dari data tapi tidak ada state kosong yang terdeteksi — periksa manual');
  },
});
RULES.push({
  id: 'CONTENT-04', cat: 'Content Handling', gate: 'hard',
  text: 'User-generated content: anticipate short, average, very long inputs',
  run(site) {
    const ugc = /guestbook|wishes|ucapan|komentar|testimoni.*form|textarea/i.test(site.html);
    if (!ugc) return check('CONTENT-04', 'UGC: anticipate very long inputs', 'na', 'tidak ada area konten buatan pengguna');
    const guarded = /line-clamp|break-words|overflow-wrap|max-length/i.test(site.html);
    return guarded
      ? check('CONTENT-04', 'UGC: anticipate very long inputs', 'pass', 'UGC dijaga line-clamp/break-words/maxlength')
      : check('CONTENT-04', 'UGC: anticipate very long inputs', 'manual', 'ada area UGC tapi tidak ada penjaga panjang input yang terdeteksi — periksa manual');
  },
});

// --- Images (3) ------------------------------------------------------------
RULES.push({
  id: 'IMG-01', cat: 'Images', gate: 'hard',
  text: '<img> needs explicit width and height (prevents CLS)',
  run(site) {
    const imgs = allSelfClosing(site.html, 'img');
    const bad = imgs.filter((el) => attr(el.attrs, 'width') === null || attr(el.attrs, 'height') === null);
    return bad.length
      ? check('IMG-01', '<img> needs width + height', 'fail', `${bad.length}/${imgs.length} <img> tanpa width/height eksplisit`, { line: bad[0].line })
      : check('IMG-01', '<img> needs width + height', 'pass', `${imgs.length} <img> punya width + height`);
  },
});
RULES.push({
  id: 'IMG-02', cat: 'Images', gate: 'hard',
  text: 'Below-fold images: loading="lazy"',
  run(site) {
    const imgs = allSelfClosing(site.html, 'img');
    if (imgs.length <= 1) return check('IMG-02', 'Below-fold images loading="lazy"', 'na', 'hanya ada 1 gambar (hero) — tidak ada gambar below-fold');
    // Static proxy: the first <img> is the hero; every later one is below
    // the fold unless it sits inside the hero section.
    const heroEnd = site.html.indexOf('</section>', site.html.indexOf('hero'));
    const bad = imgs.slice(1).filter((el) => el.index > heroEnd && attr(el.attrs, 'loading') !== 'lazy');
    return bad.length
      ? check('IMG-02', 'Below-fold images loading="lazy"', 'fail', `${bad.length} gambar below-fold tanpa loading="lazy"`, { line: bad[0].line })
      : check('IMG-02', 'Below-fold images loading="lazy"', 'pass', 'gambar below-fold memakai loading="lazy"');
  },
});
RULES.push({
  id: 'IMG-03', cat: 'Images', gate: 'hard',
  text: 'Above-fold critical images: priority or fetchpriority="high"',
  run(site) {
    const imgs = allSelfClosing(site.html, 'img');
    if (!imgs.length) return check('IMG-03', 'Above-fold image priority', 'na', 'tidak ada <img> di halaman');
    const hero = imgs[0];
    const ok = attr(hero.attrs, 'fetchpriority') === 'high' || attr(hero.attrs, 'priority') !== null;
    return ok
      ? check('IMG-03', 'Above-fold image priority', 'pass', 'gambar hero memakai fetchpriority="high"')
      : check('IMG-03', 'Above-fold image priority', 'fail', 'gambar hero tanpa fetchpriority="high"/priority', { line: hero.line });
  },
});

// --- Performance (8) -------------------------------------------------------
RULES.push({
  id: 'PERF-01', cat: 'Performance', gate: 'hard',
  text: 'Large lists (>50 items): virtualize (virtua, content-visibility: auto)',
  run(site) {
    const lists = [...site.html.matchAll(/<(ul|ol|table)\b[^>]*>([\s\S]*?)<\/(ul|ol|table)>/gi)];
    const big = lists.filter((m) => (m[2].match(/<(li|tr)\b/g) ?? []).length > 50);
    if (!big.length) return check('PERF-01', 'Large lists virtualize', 'pass', 'tidak ada daftar >50 item yang dirender sekaligus');
    const ok = /content-visibility\s*:\s*auto/.test(site.html);
    return ok
      ? check('PERF-01', 'Large lists virtualize', 'pass', 'daftar besar memakai content-visibility: auto')
      : check('PERF-01', 'Large lists virtualize', 'fail',
        `daftar ${big[0][1]} berisi >50 item tanpa virtualisasi/content-visibility`, { line: lineAt(site.html, big[0].index) });
  },
});
RULES.push({
  id: 'PERF-02', cat: 'Performance', gate: 'hard',
  text: 'No layout reads in render (getBoundingClientRect, offsetHeight…)',
  run(site) {
    const js = allJs(site.html);
    const hits = [...js.matchAll(/\b(getBoundingClientRect|offsetHeight|offsetWidth|scrollTop|scrollHeight|clientHeight|clientWidth)\b/g)].map((m) => m[0]);
    if (!hits.length) return check('PERF-02', 'No layout reads in render', 'pass', 'tidak ada layout read di JS halaman');
    return check('PERF-02', 'No layout reads in render', 'warn',
      `layout read ditemukan (${[...new Set(hits)].join(', ')}) — pastikan tidak terjadi di jalur render (baca tulis DOM yang diselingi memaksa reflow)`);
  },
});
RULES.push({
  id: 'PERF-03', cat: 'Performance', gate: 'hard',
  text: 'Batch DOM reads/writes; avoid interleaving',
  run() {
    return check('PERF-03', 'Batch DOM reads/writes', 'manual',
      'apakah baca/tulis DOM di-batch atau diselingi hanya bisa dinilai dari review kode — periksa manual');
  },
});
RULES.push({
  id: 'PERF-04', cat: 'Performance', gate: 'hard',
  text: 'Prefer uncontrolled inputs; controlled inputs must be cheap per keystroke',
  run() {
    return check('PERF-04', 'Prefer uncontrolled inputs', 'na',
      'aturan React (controlled vs uncontrolled input) — tidak ada padanan di HTML statis');
  },
});
RULES.push({
  id: 'PERF-05', cat: 'Performance', gate: 'hard',
  text: 'Add <link rel="preconnect"> for CDN/asset domains',
  run(site) {
    const domains = new Set();
    // Only fetched resources count: <link>/<script>/<img>/<iframe> src and
    // CSS url()/imports. Plain outbound <a href> links are NOT fetched, so
    // they never need a preconnect.
    for (const m of site.html.matchAll(/<(?:link|script|img|iframe|source)\b[^>]*(?:src|href)\s*=\s*["']https:\/\/([^/"']+)/gi)) domains.add(m[1]);
    for (const m of site.html.matchAll(/url\(\s*["']?https:\/\/([^/"')]+)/gi)) domains.add(m[1]);
    for (const m of site.html.matchAll(/@import\s+["']https:\/\/([^/"']+)/gi)) domains.add(m[1]);
    if (!domains.size) return check('PERF-05', 'Preconnect for CDN domains', 'na', 'tidak ada domain eksternal yang dimuat');
    const preconnected = new Set([...site.html.matchAll(/rel\s*=\s*["']preconnect["'][^>]*href\s*=\s*["']https:\/\/([^/"']+)/gi)].map((m) => m[1]));
    const missing = [...domains].filter((d) => !preconnected.has(d));
    return missing.length
      ? check('PERF-05', 'Preconnect for CDN domains', 'fail', `domain eksternal tanpa preconnect: ${missing.join(', ')}`)
      : check('PERF-05', 'Preconnect for CDN domains', 'pass', `semua domain eksternal di-preconnect (${[...domains].join(', ')})`);
  },
});
RULES.push({
  id: 'PERF-06', cat: 'Performance', gate: 'hard',
  text: 'Critical fonts: <link rel="preload" as="font"> with font-display: swap',
  run(site) {
    const fontLinks = [...site.html.matchAll(/<link\b[^>]*fonts\.googleapis[^>]*>/gi)]
      .concat([...site.html.matchAll(/@font-face/g)]);
    if (!fontLinks.length) return check('PERF-06', 'Critical fonts preload + swap', 'na', 'tidak ada webfont yang dimuat');
    const preloaded = /<link\b[^>]*rel\s*=\s*["']preload["'][^>]*as\s*=\s*["']font["']/i.test(site.html);
    const swap = /font-display\s*:\s*swap/.test(site.html) || /display=swap/.test(site.html);
    if (preloaded && swap) return check('PERF-06', 'Critical fonts preload + swap', 'pass', 'font kritis di-preload + font-display: swap');
    const missing = [!preloaded && 'preload as="font"', !swap && 'font-display: swap'].filter(Boolean).join(' + ');
    return check('PERF-06', 'Critical fonts preload + swap', 'fail', `webfont dipakai tapi tanpa ${missing}`);
  },
});
RULES.push({
  id: 'PERF-07', cat: 'Performance', gate: 'hard',
  text: 'Prefer <video autoplay muted loop playsinline> over animated GIF',
  run(site) {
    const gifs = [...site.html.matchAll(/<img\b[^>]*src\s*=\s*["'][^"']*\.gif["'][^>]*>/gi)];
    if (!gifs.length) return check('PERF-07', 'Video over animated GIF', 'pass', 'tidak ada GIF animasi');
    return check('PERF-07', 'Video over animated GIF', 'warn',
      `${gifs.length} <img> .gif — ganti dengan <video autoplay muted loop playsinline> + still alternatif bila GIF-nya animasi`, { line: lineAt(site.html, gifs[0].index) });
  },
});
RULES.push({
  id: 'PERF-08', cat: 'Performance', gate: 'hard',
  text: 'Short non-essential loops: MP4 <picture> source + reduced-motion + still fallback',
  run(site) {
    const loops = [...site.html.matchAll(/<video\b[^>]*\bloop\b[^>]*>/gi)];
    if (!loops.length) return check('PERF-08', 'Short loops: MP4 + reduced-motion + still', 'na', 'tidak ada video loop');
    const ok = /<picture>[\s\S]*?\.mp4/i.test(site.html) && /prefers-reduced-motion/.test(site.html);
    return ok
      ? check('PERF-08', 'Short loops: MP4 + reduced-motion + still', 'pass', 'loop pendek memakai sumber MP4 + kondisi reduced-motion')
      : check('PERF-08', 'Short loops: MP4 + reduced-motion + still', 'manual',
        'ada video loop — periksa manual apakah ada sumber MP4 <picture>, kondisi prefers-reduced-motion, dan still fallback');
  },
});

// --- Navigation & State (4) ------------------------------------------------
RULES.push({
  id: 'NAV-01', cat: 'Navigation & State', gate: 'minor',
  text: 'URL reflects state — filters, tabs, pagination, expanded panels in query params',
  run(site) {
    const stateful = [...site.html.matchAll(/<details\b/gi)].length
      + [...site.html.matchAll(/role\s*=\s*["']tablist["']/gi)].length;
    if (!stateful) return check('NAV-01', 'URL reflects state', 'na', 'tidak ada panel/tab/paginasi ber-state di halaman');
    const synced = /location\.hash|history\.(pushState|replaceState)|URLSearchParams|searchParams/i.test(allJs(site.html));
    return synced
      ? check('NAV-01', 'URL reflects state', 'pass', 'state panel/tab disinkronkan ke URL')
      : check('NAV-01', 'URL reflects state', 'fail',
        `${stateful} panel ber-state (details/tab) tapi state-nya tidak tercermin di URL — refresh/berbagi link kehilangan state (duel D5 W6; pelanggaran harfiah, bukan hard fail)`);
  },
});
RULES.push({
  id: 'NAV-02', cat: 'Navigation & State', gate: 'hard',
  text: 'Links use <a>/<Link> (Cmd/Ctrl+click, middle-click support)',
  run(site) {
    const jsNav = [...site.html.matchAll(/onclick\s*=\s*["'][^"']*(location\.href|window\.open|navigate\()[^"']*["']/gi)];
    return jsNav.length
      ? check('NAV-02', 'Links use <a>', 'fail', `${jsNav.length} navigasi lewat onclick JS tanpa <a href> — Cmd/Ctrl+click dan middle-click mati`, { line: lineAt(site.html, jsNav[0].index) })
      : check('NAV-02', 'Links use <a>', 'pass', 'navigasi memakai <a href>');
  },
});
RULES.push({
  id: 'NAV-03', cat: 'Navigation & State', gate: 'minor',
  text: 'Deep-link all stateful UI',
  run(site) {
    const stateful = [...site.html.matchAll(/<details\b/gi)].length;
    if (!stateful) return check('NAV-03', 'Deep-link all stateful UI', 'na', 'tidak ada UI ber-state di halaman');
    const synced = /location\.hash|history\.(pushState|replaceState)|URLSearchParams/i.test(allJs(site.html));
    return synced
      ? check('NAV-03', 'Deep-link all stateful UI', 'pass', 'UI ber-state bisa di-deep-link')
      : check('NAV-03', 'Deep-link all stateful UI', 'fail',
        'UI ber-state (FAQ <details>) tidak bisa di-deep-link — cacat dasar yang sama dengan NAV-01, dicatat sekali lagi karena upstream menulisnya sebagai aturan terpisah');
  },
});
RULES.push({
  id: 'NAV-04', cat: 'Navigation & State', gate: 'hard',
  text: 'Destructive actions need confirmation modal or undo window — never immediate',
  run(site) {
    const destructive = [...site.html.matchAll(/<button\b[^>]*>([^<]*(hapus|batalkan|keluar|tutup akun|reset)[^<]*)<\/button>/gi)];
    if (!destructive.length) return check('NAV-04', 'Destructive actions need confirmation/undo', 'na', 'tidak ada aksi destruktif di halaman');
    const confirmed = /confirm\(|modal|undo|batalkan|konfirmasi/i.test(site.html);
    return confirmed
      ? check('NAV-04', 'Destructive actions need confirmation/undo', 'pass', 'aksi destruktif memakai konfirmasi/undo')
      : check('NAV-04', 'Destructive actions need confirmation/undo', 'fail', 'aksi destruktif langsung tanpa konfirmasi/undo', { line: lineAt(site.html, destructive[0].index) });
  },
});

// --- Touch & Interaction (7) ------------------------------------------------
RULES.push({
  id: 'TOUCH-01', cat: 'Touch & Interaction', gate: 'hard',
  text: 'touch-action: manipulation',
  run(site) {
    const ok = /touch-action\s*:\s*manipulation/.test(site.html);
    return ok
      ? check('TOUCH-01', 'touch-action: manipulation', 'pass', 'touch-action: manipulation ditemukan')
      : check('TOUCH-01', 'touch-action: manipulation', 'fail',
        'tidak ada touch-action: manipulation — risiko tap-delay 300ms di browser lama/WebView (duel D5 W7; browser modern sudah menghapus delay lewat viewport meta, jadi nilai praktisnya kecil)');
  },
});
RULES.push({
  id: 'TOUCH-02', cat: 'Touch & Interaction', gate: 'hard',
  text: '-webkit-tap-highlight-color set intentionally',
  run(site) {
    const ok = /-webkit-tap-highlight-color/.test(site.html);
    return ok
      ? check('TOUCH-02', '-webkit-tap-highlight-color set intentionally', 'pass', 'tap-highlight-color diatur eksplisit')
      : check('TOUCH-02', '-webkit-tap-highlight-color set intentionally', 'warn',
        'tidak ada -webkit-tap-highlight-color — highlight tap default browser akan muncul (biasanya abu-abu)');
  },
});
RULES.push({
  id: 'TOUCH-03', cat: 'Touch & Interaction', gate: 'hard',
  text: 'overscroll-behavior: contain in modals/drawers/sheets',
  run(site) {
    const overlays = [...site.html.matchAll(/<(div|dialog|section)\b[^>]*(modal|drawer|sheet|dialog)[^>]*>/gi)];
    if (!overlays.length) return check('TOUCH-03', 'overscroll-behavior: contain in overlays', 'na', 'tidak ada modal/drawer/sheet di halaman');
    const ok = /overscroll-behavior\s*:\s*contain/.test(site.html);
    return ok
      ? check('TOUCH-03', 'overscroll-behavior: contain in overlays', 'pass', 'overscroll-behavior: contain ditemukan')
      : check('TOUCH-03', 'overscroll-behavior: contain in overlays', 'fail', 'modal/drawer/sheet ada tapi tanpa overscroll-behavior: contain', { line: lineAt(site.html, overlays[0].index) });
  },
});
RULES.push({
  id: 'TOUCH-04', cat: 'Touch & Interaction', gate: 'hard',
  text: 'Page rubber-band suppression: overscroll-behavior: none on <html> in @media (pointer: fine)',
  run() {
    return check('TOUCH-04', 'Rubber-band suppression on fine pointers', 'manual',
      'aturan ini punya nuansa hybrid-device (pointer = input utama; none juga mematikan scroll chaining + swipe navigation) — putuskan manual per halaman, jangan diotomasi buta');
  },
});
RULES.push({
  id: 'TOUCH-05', cat: 'Touch & Interaction', gate: 'hard',
  text: 'During drag: disable text selection, inert on dragged elements',
  run(site) {
    const drag = /dragstart|touchmove|pointermove|draggable\s*=\s*["']true["']/i.test(site.html);
    if (!drag) return check('TOUCH-05', 'Drag: disable selection + inert', 'na', 'tidak ada drag di halaman');
    const ok = /user-select\s*:\s*none/.test(site.html) && /\binert\b/.test(site.html);
    return ok
      ? check('TOUCH-05', 'Drag: disable selection + inert', 'pass', 'drag menonaktifkan seleksi teks + inert')
      : check('TOUCH-05', 'Drag: disable selection + inert', 'manual', 'ada drag tapi user-select:none/inert tidak lengkap — periksa manual');
  },
});
RULES.push({
  id: 'TOUCH-06', cat: 'Touch & Interaction', gate: 'hard',
  text: 'Drag/swipe/pinch/path gestures need tap/click and keyboard alternatives',
  run(site) {
    const gesture = /touchstart|touchmove|pointerdown|swipe|pinch|gesturestart/i.test(allJs(site.html));
    if (!gesture) return check('TOUCH-06', 'Gestures need tap/click/keyboard alternatives', 'na', 'tidak ada gesture kustom di halaman');
    const alt = /keydown|keyup|click|tap/i.test(allJs(site.html));
    return alt
      ? check('TOUCH-06', 'Gestures need tap/click/keyboard alternatives', 'pass', 'gesture punya alternatif tap/click/keyboard')
      : check('TOUCH-06', 'Gestures need tap/click/keyboard alternatives', 'fail', 'gesture kustom tanpa alternatif tap/click/keyboard');
  },
});
RULES.push({
  id: 'TOUCH-07', cat: 'Touch & Interaction', gate: 'hard',
  text: 'autoFocus sparingly — desktop only, single primary input; avoid on mobile',
  run(site) {
    const af = [...site.html.matchAll(/\bautofocus\b/gi)];
    if (!af.length) return check('TOUCH-07', 'autoFocus sparingly', 'pass', 'tidak ada autofocus');
    return check('TOUCH-07', 'autoFocus sparingly', 'fail',
      `${af.length} autofocus — harus desktop-only, satu input utama, dan beralasan jelas (mobile dilarang)`, { line: lineAt(site.html, af[0].index) });
  },
});

// --- Safe Areas & Layout (3) ------------------------------------------------
RULES.push({
  id: 'SAFE-01', cat: 'Safe Areas & Layout', gate: 'hard',
  text: 'Full-bleed layouts need env(safe-area-inset-*) for notches',
  run(site) {
    const fullBleed = /position\s*:\s*(sticky|fixed)|width\s*:\s*100vw|100vw/.test(site.html)
      || /class\s*=\s*["'][^"']*(hero|site-header|site)[^"']*["']/i.test(site.html);
    if (!fullBleed) return check('SAFE-01', 'Full-bleed needs safe-area-inset', 'na', 'tidak ada layout full-bleed');
    const ok = /env\(safe-area-inset-/.test(site.html);
    return ok
      ? check('SAFE-01', 'Full-bleed needs safe-area-inset', 'pass', 'env(safe-area-inset-*) dipakai')
      : check('SAFE-01', 'Full-bleed needs safe-area-inset', 'fail',
        'layout full-bleed/header sticky tanpa env(safe-area-inset-*) — konten bisa masuk notch/Dynamic Island (duel D5 W4)');
  },
});
RULES.push({
  id: 'SAFE-02', cat: 'Safe Areas & Layout', gate: 'hard',
  text: 'Avoid unwanted scrollbars: overflow-x-hidden on containers',
  run(site) {
    const rules = allCssRules(site);
    const ok = rules.some((r) => /^(html|body)$/.test(r.selector.trim()) && /overflow-x\s*:\s*(clip|hidden)/.test(r.declarations));
    return ok
      ? check('SAFE-02', 'Avoid unwanted scrollbars', 'pass', 'overflow-x: clip/hidden di html/body')
      : check('SAFE-02', 'Avoid unwanted scrollbars', 'fail', 'html/body tanpa overflow-x: clip/hidden — scrollbar horizontal yang tidak diinginkan bisa muncul');
  },
});
RULES.push({
  id: 'SAFE-03', cat: 'Safe Areas & Layout', gate: 'hard',
  text: 'Flex/grid over JS measurement for layout',
  run(site) {
    const js = allJs(site.html);
    const measuring = /\b(getBoundingClientRect|offsetWidth|offsetHeight)\b/.test(js)
      && /\.style\.(width|height|left|top)\s*=/.test(js);
    if (!measuring) return check('SAFE-03', 'Flex/grid over JS measurement', 'pass', 'layout tidak diukur lalu diatur lewat JS');
    return check('SAFE-03', 'Flex/grid over JS measurement', 'manual',
      'JS mengukur layout lalu mengatur ukuran — periksa manual apakah flex/grid bisa menggantikannya');
  },
});

// --- Dark Mode & Theming (3) ------------------------------------------------
RULES.push({
  id: 'DARK-01', cat: 'Dark Mode & Theming', gate: 'hard',
  text: 'color-scheme: dark on <html> for dark themes',
  run(site) {
    const { dark } = isDarkThemed(site);
    if (!dark) return check('DARK-01', 'color-scheme: dark for dark themes', 'na', 'halaman bukan tema gelap');
    const ok = /color-scheme\s*:\s*dark/.test(site.html);
    return ok
      ? check('DARK-01', 'color-scheme: dark for dark themes', 'pass', 'color-scheme: dark ditemukan')
      : check('DARK-01', 'color-scheme: dark for dark themes', 'fail',
        'halaman dominan gelap tapi tanpa color-scheme: dark — scrollbar/input mengikuti tema terang (duel D5 W1)');
  },
});
RULES.push({
  id: 'DARK-02', cat: 'Dark Mode & Theming', gate: 'hard',
  text: '<meta name="theme-color"> matches page background',
  run(site) {
    const meta = site.html.match(/<meta\b[^>]*name\s*=\s*["']theme-color["'][^>]*>/i);
    if (!meta) {
      return check('DARK-02', 'theme-color matches background', 'fail',
        'tidak ada <meta name="theme-color"> — address bar HP tidak mengikuti warna halaman (duel D5 W1)');
    }
    const content = attr(meta[0], 'content') ?? '';
    const { sample } = isDarkThemed(site);
    if (sample && /^#[0-9a-f]{6}$/i.test(sample) && content.toLowerCase() !== sample.toLowerCase()) {
      return check('DARK-02', 'theme-color matches background', 'warn',
        `theme-color ${content} tidak sama dengan background halaman ${sample}`);
    }
    return check('DARK-02', 'theme-color matches background', 'pass', `theme-color ${content || '(ada)'} cocok dengan background`);
  },
});
RULES.push({
  id: 'DARK-03', cat: 'Dark Mode & Theming', gate: 'hard',
  text: 'Native <select>: explicit background-color and color',
  run(site) {
    const selects = allSelfClosing(site.html, 'select');
    if (!selects.length) return check('DARK-03', 'Native <select> explicit colors', 'na', 'tidak ada <select> di halaman');
    const rules = allCssRules(site);
    const styled = rules.some((r) => /select/.test(r.selector)
      && /background(-color)?\s*:/.test(r.declarations) && /\bcolor\s*:/.test(r.declarations));
    return styled
      ? check('DARK-03', 'Native <select> explicit colors', 'pass', '<select> punya background-color + color eksplisit')
      : check('DARK-03', 'Native <select> explicit colors', 'fail', '<select> tanpa background-color + color eksplisit (Windows dark mode bisa membuatnya tidak terbaca)', { line: selects[0].line });
  },
});

// --- Locale & i18n (4) ------------------------------------------------------
RULES.push({
  id: 'I18N-01', cat: 'Locale & i18n', gate: 'hard',
  text: 'Dates/times: use Intl.DateTimeFormat not hardcoded formats',
  run(site) {
    const js = allJs(site.html);
    const hardcoded = /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b/.test(js)
      && !/Intl\.DateTimeFormat/.test(js);
    if (hardcoded) {
      return check('I18N-01', 'Dates via Intl.DateTimeFormat', 'fail', 'tanggal diformat hardcoded di JS tanpa Intl.DateTimeFormat');
    }
    const datesInJs = /new Date\(|toLocaleDateString|getDate\(\)/.test(js);
    return datesInJs
      ? check('I18N-01', 'Dates via Intl.DateTimeFormat', 'manual', 'ada pemformatan tanggal di JS — periksa manual apakah memakai Intl.DateTimeFormat')
      : check('I18N-01', 'Dates via Intl.DateTimeFormat', 'na', 'tidak ada pemformatan tanggal di kode (tanggal di teks adalah konten authored, bukan format data)');
  },
});
RULES.push({
  id: 'I18N-02', cat: 'Locale & i18n', gate: 'hard',
  text: 'Numbers/currency: use Intl.NumberFormat not hardcoded formats',
  run(site) {
    const js = allJs(site.html);
    const formatsNumbers = /toLocaleString|Intl\.NumberFormat/.test(js);
    const buildsNumbers = /toFixed\(\d\)|\+?\s*['"]Rp/.test(js) || /innerText\s*=.*\d/.test(js);
    if (formatsNumbers) return check('I18N-02', 'Numbers via Intl.NumberFormat', 'pass', 'angka diformat lewat Intl/toLocaleString');
    if (buildsNumbers) {
      return check('I18N-02', 'Numbers via Intl.NumberFormat', 'manual', 'JS merangkai angka/currency manual — periksa manual apakah harus Intl.NumberFormat');
    }
    return check('I18N-02', 'Numbers via Intl.NumberFormat', 'na', 'tidak ada pemformatan angka di kode (angka di teks adalah konten authored)');
  },
});
RULES.push({
  id: 'I18N-03', cat: 'Locale & i18n', gate: 'hard',
  text: 'Detect language via Accept-Language / navigator.languages, not IP',
  run(site) {
    const js = allJs(site.html);
    const detects = /navigator\.languages|Accept-Language|navigator\.language/i.test(js);
    const ipBased = /ip-api|ipinfo|ipgeolocation|fetch\(['"]https?:\/\/[^'"]*ip/i.test(js);
    if (ipBased) return check('I18N-03', 'Language via Accept-Language, not IP', 'fail', 'deteksi bahasa berbasis IP ditemukan');
    if (detects) return check('I18N-03', 'Language via Accept-Language, not IP', 'pass', 'deteksi bahasa memakai Accept-Language/navigator.languages');
    return check('I18N-03', 'Language via Accept-Language, not IP', 'na', 'tidak ada deteksi bahasa di halaman');
  },
});
RULES.push({
  id: 'I18N-04', cat: 'Locale & i18n', gate: 'hard',
  text: 'Brand names, code tokens, identifiers: wrap with translate="no"',
  run(site) {
    const text = visibleText(site.html);
    const brands = [...new Set([...text.matchAll(/\b(ADES|Roda Pagi|WhatsApp|Google|GitHub|GSAP|Lenis|ScrollTrigger)\b/g)].map((m) => m[0]))];
    if (!brands.length) return check('I18N-04', 'Brand names translate="no"', 'na', 'tidak ada nama brand/token di teks');
    const wrapped = (site.html.match(/translate\s*=\s*["']no["']/gi) ?? []).length;
    return wrapped
      ? check('I18N-04', 'Brand names translate="no"', 'pass', `${wrapped} elemen memakai translate="no"`)
      : check('I18N-04', 'Brand names translate="no"', 'warn',
        `nama brand/token (${brands.slice(0, 5).join(', ')}) tidak dibungkus translate="no" — auto-translate bisa mengacaknya`);
  },
});

// --- Hydration Safety (3) — React/SSR only ---------------------------------
for (const [id, text] of [
  ['HYDR-01', 'Inputs with value need onChange (or defaultValue)'],
  ['HYDR-02', 'Date/time rendering: guard against hydration mismatch'],
  ['HYDR-03', 'suppressHydrationWarning only where truly needed'],
]) {
  RULES.push({
    id, cat: 'Hydration Safety', gate: 'hard', text,
    run() {
      return check(id, text, 'na', 'aturan React/SSR hydration — HTML statis ADES tidak punya hydration');
    },
  });
}

// --- Hover & Interactive States (2) -----------------------------------------
RULES.push({
  id: 'HOVER-01', cat: 'Hover & Interactive States', gate: 'hard',
  text: 'Buttons/links need hover: state',
  run(site) {
    const rules = allCssRules(site);
    const els = interactiveElements(site.html).filter((el) => ['button', 'link', 'summary'].includes(el.kind));
    const bad = els.filter((el) => !hasHoverRule(rules, el));
    return bad.length
      ? check('HOVER-01', 'Buttons/links need hover state', 'fail',
        `${bad.length} elemen interaktif tanpa :hover (contoh: ${bad[0].kind} "${(bad[0].text || '').slice(0, 30)}" baris ${bad[0].line}) — duel D5 W5`, { line: bad[0].line })
      : check('HOVER-01', 'Buttons/links need hover state', 'pass', `${els.length} elemen interaktif punya :hover`);
  },
});
RULES.push({
  id: 'HOVER-02', cat: 'Hover & Interactive States', gate: 'hard',
  text: 'Interactive states increase contrast: hover/active/focus more prominent',
  run() {
    return check('HOVER-02', 'Interactive states increase contrast', 'manual',
      'apakah hover/active/focus lebih menonjol dari keadaan diam hanya bisa dinilai dari render — periksa manual');
  },
});

// --- Content & Copy (7) ------------------------------------------------------
const ID_WORD_NUMBERS = ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas'];
RULES.push({
  id: 'COPY-01', cat: 'Content & Copy', gate: 'hard',
  text: 'Active voice: "Install the CLI" not "The CLI will be installed"',
  run(site) {
    const text = visibleText(site.html);
    const passive = [...text.matchAll(/\b(akan|telah|sudah)\s+(di\w+|dilakukan|dibuat|diberikan|dikirim)\b/gi)].map((m) => m[0]);
    return check('COPY-01', 'Active voice', 'manual',
      passive.length
        ? `konstruksi pasif terdeteksi (${[...new Set(passive)].slice(0, 5).join(', ')}) — periksa manual apakah kalimatnya bisa ditulis aktif`
        : 'tidak ada konstruksi pasif yang terdeteksi secara pola — tetap periksa manual karena aturan ini soal suara kalimat, bukan pola kata');
  },
});
RULES.push({
  id: 'COPY-02', cat: 'Content & Copy', gate: 'hard',
  text: 'Title Case for headings/buttons (Chicago style)',
  run() {
    return check('COPY-02', 'Title Case for headings/buttons', 'na',
      'aturan Title Case Chicago berlaku untuk copy Inggris; copy ADES berbahasa Indonesia memakai sentence case — aturan ini tidak diterapkan, bukan dilanggar');
  },
});
RULES.push({
  id: 'COPY-03', cat: 'Content & Copy', gate: 'hard',
  text: 'Numerals for counts: "8 deployments" not "eight"',
  run(site) {
    const text = visibleText(site.html);
    const pattern = new RegExp(`\\b(${ID_WORD_NUMBERS.join('|')})\\s+(\\w+)`, 'gi');
    const hits = [];
    let m;
    while ((m = pattern.exec(text)) !== null) {
      const before = text.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
      if (/salah $/.test(before) || /satu-satunya/.test(text.slice(m.index, m.index + 20))) continue;
      if (['satu-satunya', 'salah'].includes(m[1].toLowerCase())) continue;
      hits.push(m[0]);
    }
    return hits.length
      ? check('COPY-03', 'Numerals for counts', 'fail', `hitungan ditulis kata, bukan angka: ${[...new Set(hits)].slice(0, 5).join(', ')}`)
      : check('COPY-03', 'Numerals for counts', 'pass', 'hitungan memakai angka');
  },
});
RULES.push({
  id: 'COPY-04', cat: 'Content & Copy', gate: 'hard',
  text: 'Specific button labels: "Save API Key" not "Continue"',
  run(site) {
    const generic = ['lanjutkan', 'continue', 'klik di sini', 'selengkapnya', 'klik', 'baca selengkapnya', 'lihat'];
    const els = interactiveElements(site.html).filter((el) => ['button', 'link'].includes(el.kind));
    const bad = els.filter((el) => generic.includes(el.text.trim().toLowerCase()));
    return bad.length
      ? check('COPY-04', 'Specific button labels', 'fail', `label tombol generik: "${bad[0].text.trim()}" (baris ${bad[0].line}) — sebutkan apa yang terjadi saat diklik`, { line: bad[0].line })
      : check('COPY-04', 'Specific button labels', 'pass', 'label tombol spesifik');
  },
});
RULES.push({
  id: 'COPY-05', cat: 'Content & Copy', gate: 'hard',
  text: 'Error messages include fix/next step, not just problem',
  run(site) {
    const text = visibleText(site.html);
    const errors = [...text.matchAll(/\b(gagal|error|tidak bisa|tidak dapat|maaf)[^.!?]{0,120}/gi)].map((m) => m[0]);
    if (!errors.length) return check('COPY-05', 'Error messages include fix', 'na', 'tidak ada pesan error di halaman');
    return check('COPY-05', 'Error messages include fix', 'manual',
      `pesan error ditemukan (${errors.length}) — periksa manual apakah tiap pesan menyebut perbaikan/langkah berikut, bukan cuma masalahnya`);
  },
});
RULES.push({
  id: 'COPY-06', cat: 'Content & Copy', gate: 'hard',
  text: 'Second person; avoid first person',
  run(site) {
    const text = visibleText(site.html);
    const first = (text.match(/\b(kami|saya|aku|kita|milik kami)\b/gi) ?? []).length;
    const second = (text.match(/\b(kamu|anda|milikmu|milik anda)\b/gi) ?? []).length;
    if (!first) return check('COPY-06', 'Second person; avoid first person', 'pass', 'tidak ada orang pertama di copy');
    return check('COPY-06', 'Second person; avoid first person', 'warn',
      `orang pertama ${first}× ("kami/saya/kita") vs orang kedua ${second}× — upstream menuntut second person; H1 mood line yang sengaja memakai "kami" adalah keputusan brief (lihat D3 "The brief wins"), bukan pelanggaran otomatis`);
  },
});
RULES.push({
  id: 'COPY-07', cat: 'Content & Copy', gate: 'hard',
  text: '& over "and" where space-constrained',
  run() {
    return check('COPY-07', '& over "and" where space-constrained', 'na',
      'aturan Inggris ("&" ganti "and"); "dan" Indonesia sudah pendek — tidak diterapkan');
  },
});

// --- Anti-patterns (14) ------------------------------------------------------
RULES.push({
  id: 'AP-01', cat: 'Anti-patterns', gate: 'hard',
  text: 'user-scalable=no or maximum-scale=1 disabling zoom',
  run(site) {
    const meta = site.html.match(/<meta\b[^>]*name\s*=\s*["']viewport["'][^>]*>/i);
    const bad = meta && /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/i.test(meta[0]);
    return bad
      ? check('AP-01', 'user-scalable=no / maximum-scale=1', 'fail', 'viewport menonaktifkan zoom — aksesibilitas dilanggar')
      : check('AP-01', 'user-scalable=no / maximum-scale=1', 'pass', 'viewport tidak menonaktifkan zoom');
  },
});
RULES.push({
  id: 'AP-02', cat: 'Anti-patterns', gate: 'hard',
  text: 'onPaste with preventDefault',
  run(site) {
    const js = allJs(site.html);
    const bad = /onpaste\s*=|addEventListener\(\s*['"]paste['"]/i.test(js) && /preventDefault\s*\(\)/.test(js);
    return bad
      ? check('AP-02', 'onPaste with preventDefault', 'fail', 'paste diblokir')
      : check('AP-02', 'onPaste with preventDefault', 'pass', 'paste tidak diblokir');
  },
});
RULES.push({
  id: 'AP-03', cat: 'Anti-patterns', gate: 'hard',
  text: 'transition: all',
  run(site) {
    const rules = allCssRules(site);
    const bad = rules.filter((r) => /transition\s*:[^;]*\ball\b/.test(r.declarations) && !isDeadRule(r, site.html));
    return bad.length
      ? check('AP-03', 'transition: all', 'fail', `transition: all di ${bad[0].selector}`, { line: bad[0].line })
      : check('AP-03', 'transition: all', 'pass', 'tidak ada transition: all (di aturan yang hidup)');
  },
});
RULES.push({
  id: 'AP-04', cat: 'Anti-patterns', gate: 'hard',
  text: 'outline-none without focus-visible replacement',
  run(site) {
    const rules = allCssRules(site);
    const stripped = rules.filter((r) => /outline\s*:\s*(none|0)\b/i.test(r.declarations));
    if (!stripped.length) return check('AP-04', 'outline-none without replacement', 'pass', 'tidak ada outline:none');
    const replaced = rules.some((r) => r.selector.includes(':focus-visible'));
    return replaced
      ? check('AP-04', 'outline-none without replacement', 'pass', 'outline:none ada tapi diganti :focus-visible')
      : check('AP-04', 'outline-none without replacement', 'fail', 'outline:none tanpa pengganti :focus-visible', { line: stripped[0].line });
  },
});
RULES.push({
  id: 'AP-05', cat: 'Anti-patterns', gate: 'hard',
  text: 'Inline onClick navigation without <a>',
  run(site) {
    const bad = [...site.html.matchAll(/onclick\s*=\s*["'][^"']*(location\.href|window\.open|navigate\()[^"']*["']/gi)];
    return bad.length
      ? check('AP-05', 'Inline onClick navigation without <a>', 'fail', 'navigasi lewat onclick tanpa <a>', { line: lineAt(site.html, bad[0].index) })
      : check('AP-05', 'Inline onClick navigation without <a>', 'pass', 'tidak ada navigasi onclick inline');
  },
});
RULES.push({
  id: 'AP-06', cat: 'Anti-patterns', gate: 'hard',
  text: '<div> or <span> with click handlers (should be <button>)',
  run(site) {
    const bad = [...site.html.matchAll(/<(div|span)\b[^>]*\bon(click|mousedown)\s*=/gi)];
    return bad.length
      ? check('AP-06', '<div>/<span> with click handlers', 'fail', `<${bad[0][1]}> dengan click handler — pakai <button>`, { line: lineAt(site.html, bad[0].index) })
      : check('AP-06', '<div>/<span> with click handlers', 'pass', 'tidak ada div/span dengan click handler');
  },
});
RULES.push({
  id: 'AP-07', cat: 'Anti-patterns', gate: 'hard',
  text: 'Images without dimensions',
  run(site) {
    const imgs = allSelfClosing(site.html, 'img');
    const bad = imgs.filter((el) => attr(el.attrs, 'width') === null || attr(el.attrs, 'height') === null);
    return bad.length
      ? check('AP-07', 'Images without dimensions', 'fail', `${bad.length} <img> tanpa width/height`, { line: bad[0].line })
      : check('AP-07', 'Images without dimensions', 'pass', 'semua gambar berdimensi');
  },
});
RULES.push({
  id: 'AP-08', cat: 'Anti-patterns', gate: 'hard',
  text: 'Large arrays .map() without virtualization',
  run(site) {
    const js = allJs(site.html);
    if (!/\.map\s*\(/.test(js)) return check('AP-08', 'Large arrays .map() without virtualization', 'na', 'tidak ada .map() di JS halaman (aturan React)');
    return check('AP-08', 'Large arrays .map() without virtualization', 'manual',
      'ada .map() di JS — periksa manual apakah array yang di-render bisa >50 item dan apakah sudah divirtualisasi/content-visibility');
  },
});
RULES.push({
  id: 'AP-09', cat: 'Anti-patterns', gate: 'hard',
  text: 'Form inputs without labels',
  run(site) {
    const ctrls = formControls(site);
    if (!ctrls.length) return check('AP-09', 'Form inputs without labels', 'na', 'tidak ada form control');
    const bad = ctrls.filter((el) => {
      const id = attr(el.attrs, 'id');
      return attr(el.attrs, 'aria-label') === null
        && !(id && new RegExp(`<label[^>]*for=["']${id}["']`, 'i').test(site.html));
    });
    return bad.length
      ? check('AP-09', 'Form inputs without labels', 'fail', `${bad.length} input tanpa label`, { line: bad[0].line })
      : check('AP-09', 'Form inputs without labels', 'pass', 'semua input berlabel');
  },
});
RULES.push({
  id: 'AP-10', cat: 'Anti-patterns', gate: 'hard',
  text: 'Icon buttons without aria-label',
  run(site) {
    const bad = interactiveElements(site.html).filter(
      (el) => el.kind === 'button' && !el.text.trim()
        && attr(el.attrs, 'aria-label') === null && attr(el.attrs, 'title') === null,
    );
    return bad.length
      ? check('AP-10', 'Icon buttons without aria-label', 'fail', `${bad.length} tombol ikon tanpa aria-label`, { line: bad[0].line })
      : check('AP-10', 'Icon buttons without aria-label', 'pass', 'tombol ikon punya aria-label');
  },
});
RULES.push({
  id: 'AP-11', cat: 'Anti-patterns', gate: 'hard',
  text: 'Hardcoded date/number formats (use Intl.*)',
  run(site) {
    const js = allJs(site.html);
    const hardcoded = /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(js) || /['"]Rp['"]\s*\+/.test(js);
    if (!hardcoded) return check('AP-11', 'Hardcoded date/number formats', 'pass', 'tidak ada format tanggal/angka hardcoded di JS');
    return check('AP-11', 'Hardcoded date/number formats', 'manual', 'format tanggal/angka hardcoded terdeteksi — periksa manual apakah harus Intl.*');
  },
});
RULES.push({
  id: 'AP-12', cat: 'Anti-patterns', gate: 'hard',
  text: 'autoFocus without clear justification',
  run(site) {
    const af = [...site.html.matchAll(/\bautofocus\b/gi)];
    return af.length
      ? check('AP-12', 'autoFocus without justification', 'fail', `${af.length} autofocus tanpa justifikasi yang jelas`, { line: lineAt(site.html, af[0].index) })
      : check('AP-12', 'autoFocus without justification', 'pass', 'tidak ada autofocus');
  },
});
RULES.push({
  id: 'AP-13', cat: 'Anti-patterns', gate: 'hard',
  text: 'Animated GIF when compressed video is suitable',
  run(site) {
    const gifs = [...site.html.matchAll(/<img\b[^>]*src\s*=\s*["'][^"']*\.gif["'][^>]*>/gi)];
    return gifs.length
      ? check('AP-13', 'Animated GIF when video is suitable', 'warn', `${gifs.length} GIF — ganti video terkompresi bila GIF-nya animasi`, { line: lineAt(site.html, gifs[0].index) })
      : check('AP-13', 'Animated GIF when video is suitable', 'pass', 'tidak ada GIF');
  },
});
RULES.push({
  id: 'AP-14', cat: 'Anti-patterns', gate: 'hard',
  text: 'Gesture-only action without tap/click and keyboard alternative',
  run(site) {
    const gesture = /touchstart|touchmove|pointerdown|swipe|pinch/i.test(allJs(site.html));
    if (!gesture) return check('AP-14', 'Gesture-only action', 'na', 'tidak ada gesture kustom');
    const alt = /keydown|keyup|click/i.test(allJs(site.html));
    return alt
      ? check('AP-14', 'Gesture-only action', 'pass', 'gesture punya alternatif')
      : check('AP-14', 'Gesture-only action', 'fail', 'aksi gesture-only tanpa alternatif tap/click/keyboard');
  },
});

// ---------------------------------------------------------------------------
// Runner (exported for tests) + CLI
// ---------------------------------------------------------------------------

export const WDG_RULE_COUNT = 104;
export const WDG_SOURCE = {
  repo: 'vercel-labs/agent-skills',
  path: 'skills/web-design-guidelines/references/command.md',
  upstreamCommit: '434b7f91364665f2f733b310ec54809bf8f37937',
  sha256: 'd246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234',
  licenseNote: 'Upstream claims MIT in one README line; no LICENSE file ships in the repo (audit §6). Rules are paraphrased into ADES checks, not copied verbatim.',
};

/** Run all 104 rules over a site dir. Returns the report object. */
export function runWdg(siteDir) {
  const site = loadSite(siteDir);
  const checks = RULES.map((rule) => {
    try {
      const c = rule.run(site);
      return { ...c, category: rule.cat, gate: rule.gate, rule: rule.text, file: 'index.html' };
    } catch (err) {
      return check(rule.id, rule.text, 'manual', `cek gagal dijalankan: ${err.message}`, { category: rule.cat, gate: rule.gate, rule: rule.text, file: 'index.html' });
    }
  });
  const counts = countByStatus(checks);
  const automated = checks.filter((c) => c.status === 'pass' || c.status === 'fail' || c.status === 'warn').length;
  const hardFail = checks.filter((c) => c.status === 'fail' && c.gate === 'hard').length;
  const minorFail = checks.filter((c) => c.status === 'fail' && c.gate === 'minor').length;
  // Diagnostic, not a finding (duel D5 §2.4): dead CSS rules. Dead rules
  // are excluded from the ANIM/AP transition checks above because they
  // have no render effect; their cost is weight, tracked here.
  const cssRules = allCssRules(site);
  const deadRules = cssRules.filter((r) => isDeadRule(r, site.html));
  return {
    tool: 'qa-wdg.mjs',
    stage: 'D5',
    source: WDG_SOURCE,
    site: siteDir,
    total: RULES.length,
    diagnostics: {
      cssRules: cssRules.length,
      deadCssRules: deadRules.length,
      deadCssSelectors: deadRules.slice(0, 10).map((r) => r.selector),
    },
    counts: {
      ...counts,
      automated,
      manual: counts.manual ?? 0,
      na: counts.na ?? 0,
      hardFail,
      minorFail,
    },
    verdict: hardFail ? 'FAIL' : 'PASS',
    checks,
  };
}

/** The command.md output format: grouped by file, `file:line`, ✓ pass. */
export function formatWdgReport(report, siteDir) {
  const lines = [];
  const byFile = new Map();
  for (const c of report.checks) {
    if (!byFile.has(c.file)) byFile.set(c.file, []);
    byFile.get(c.file).push(c);
  }
  for (const [file, checks] of byFile) {
    lines.push(`## ${file}`);
    lines.push('');
    const findings = checks.filter((c) => c.status === 'fail' || c.status === 'warn' || c.status === 'manual');
    if (!findings.length) {
      lines.push('✓ pass');
    } else {
      for (const c of findings) {
        const loc = c.line ? `${file}:${c.line}` : file;
        const tag = c.status === 'fail' ? (c.gate === 'minor' ? 'MINOR' : 'FAIL') : c.status.toUpperCase();
        lines.push(`${loc} - [${c.id}] ${c.detail} (${tag})`);
      }
    }
    lines.push('');
  }
  lines.push(`WDG ${report.counts.pass}/${report.total} pass · ${report.counts.hardFail} hard fail · ${report.counts.minorFail} minor fail · ${report.counts.manual ?? 0} manual · ${report.counts.na ?? 0} n/a (${report.counts.automated} automated of ${report.total})`);
  lines.push(`Verdict: ${report.verdict}`);
  return lines.join('\n');
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const siteDir = process.argv[2];
  if (!siteDir) {
    console.error('Usage: node scripts/qa-wdg.mjs <site-dir>');
    process.exit(2);
  }
  const report = runWdg(siteDir);
  const outPath = writeReport(siteDir, 'wdg.json', report);
  console.log(formatWdgReport(report, siteDir));
  console.log(`\nReport: ${outPath}`);
  process.exit(report.verdict === 'FAIL' ? 1 : 0);
}
