#!/usr/bin/env node
/**
 * qa-ux-rules.mjs — ADES-Muse Fase 15 Bagian C, tahap D2 (pola & token UX).
 *
 * ui-ux-pro-max-skill (nextlevelbuilder/ui-ux-pro-max-skill, MIT,
 * v2.15.0, komit 24355cfc) as the check source: the skill's
 * quick-reference.md lists 240 rules in 10 categories (the audit's
 * "141" counted only ux-guidelines.csv; quick-reference.md also merges
 * app-interface.csv additions — see data/ux-rules.json, open item).
 * Of those 240, 38 entries are implemented here as checks X01–X31
 * (the rest are manual / na / conditional in the catalog). Each check
 * records its source rule id + priority from the catalog.
 *
 * Severity follows the catalog priority, not the checker author's
 * taste: CRITICAL / HIGH → fail when violated; MEDIUM / LOW → warn.
 * Two documented calibrations (do not change casually):
 * - X25 (tap-delay, CRITICAL): modern browsers already remove the
 *   300ms delay when the viewport meta sets width=device-width, so a
 *   site with that meta passes even without touch-action: manipulation.
 * - X28 (breakpoint-consistency, HIGH): the canonical set 375/768/
 *   1024/1440 is an example ("mis."), not a mandate — mobile-first
 *   base styles + 2 systematic breakpoints warns, it does not fail;
 *   ≤1 breakpoint fails.
 *
 * Rendered checks (X08 touch-target, X14 horizontal-scroll, X16
 * readable-font-size) run in Playwright at 390×844, following the
 * W2 qa-taste-pregate.mjs pattern. If the browser cannot launch, those
 * checks are `not_verified` — never silently passed. Use --no-render
 * to skip the browser deliberately (same result, stated up front).
 *
 * Overlaps, recorded not hidden:
 * - X20 (no raw hex outside :root) vs W2 hallmark F01 (token purity):
 *   different thing — F01 checks the CONTRACT declares tokens; X20
 *   checks the BUILT CSS uses vars, not hex. Both stay.
 * - X30 (single duration) vs D6 M09 (motion audit): X30 is the
 *   pro-max "one duration for all" rule; D6 owns the motion policy.
 *   X30 warns; D6 decides.
 *
 * Usage:
 *   node scripts/qa-ux-rules.mjs <site-dir> [--tokens <tokens.json>] [--no-render]
 *   Writes <site-dir>/qa/ux-rules.json. Exit 0 when no check fails,
 *   1 when any check fails, 2 on usage error.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import {
  loadSite, allCssRules, parseDeclarations, visibleText, writeReport,
  check, countByStatus, containsEmoji, msValues,
} from './qa-direction-shared.mjs';
import { contrastRatio } from '../src/compiler/contrast.mjs';
import { X16_PROSE_MIN_PX, X16_META_MIN_PX, X16_META_CLASSES } from '../src/compiler/site-kind.mjs';
import { acquireBrowser } from './browser-pool.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const UX_RULES = JSON.parse(readFileSync(join(REPO, 'data', 'ux-rules.json'), 'utf8'));

function ruleMeta(checkId) {
  const rules = UX_RULES.rules.filter((r) => r.check === checkId && r.status === 'implemented');
  return rules.map((r) => ({ ruleId: r.id, priority: r.priority, rule: r.rule }));
}

function failOn(priority) {
  return priority === 'CRITICAL' || priority === 'HIGH';
}

// --- CSS var resolution -------------------------------------------------

function buildVarMap(rules) {
  const map = {};
  for (const r of rules) {
    if (r.selector === ':root') {
      const decls = parseDeclarations(r.declarations);
      for (const [k, v] of Object.entries(decls)) {
        if (k.startsWith('--')) map[k] = v;
      }
    }
  }
  return map;
}

function resolveValue(value, varMap, depth = 0) {
  if (typeof value !== 'string' || depth > 5) return value;
  return value.replace(/var\(\s*(--[a-zA-Z0-9-]+)\s*(?:,[^)]*)?\)/g, (_, name) => {
    const v = varMap[name];
    return v !== undefined ? resolveValue(v, varMap, depth + 1) : _;
  });
}

function hexIn(value) {
  if (typeof value !== 'string') return null;
  const m = value.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/);
  return m ? m[0] : null;
}

function isLargeText(decls) {
  const size = decls['font-size'] ?? '';
  const px = [...size.matchAll(/([\d.]+)px/g)].map((m) => Number(m[1]));
  const weight = Number(decls['font-weight'] ?? 400);
  if (px.some((n) => n >= 24)) return true;
  if (px.some((n) => n >= 18.66) && weight >= 700) return true;
  return false;
}

// --- Static checks -------------------------------------------------------

export function runStaticChecks(site, tokensPath) {
  const checks = [];
  const { html, contract } = site;
  const rules = allCssRules(site);
  const varMap = buildVarMap(rules);
  const text = visibleText(html);

  // X01 — contract contrast pairs, recomputed (CRITICAL).
  {
    const pairs = contract?.palette?.contrast ?? [];
    if (!contract) {
      checks.push(check('X01', 'color-contrast', 'not_verified', 'tidak ada visual-contract.json — pasangan kontras tidak bisa diverifikasi', { rules: ruleMeta('X01') }));
    } else if (pairs.length === 0) {
      checks.push(check('X01', 'color-contrast', 'warn', 'kontrak tidak mendeklarasikan pasangan kontras — tidak ada yang diverifikasi', { rules: ruleMeta('X01') }));
    } else {
      const bad = [];
      for (const p of pairs) {
        const fg = (p.text ?? '').match(/#[0-9a-fA-F]{6}\b/)?.[0] ?? null;
        const bg = (p.background ?? '').match(/#[0-9a-fA-F]{6}\b/)?.[0] ?? null;
        if (!fg || !bg) { bad.push(`tanpa hex: ${JSON.stringify(p)}`); continue; }
        const ratio = contrastRatio(fg, bg);
        if (ratio === null) { bad.push(`hex tak valid: ${p.text} / ${p.background}`); continue; }
        const threshold = String(p.size ?? '').startsWith('large') ? 3 : 4.5;
        if (Math.abs(ratio - Number(p.ratio ?? NaN)) > 0.05) bad.push(`klaim ${fg} on ${bg}: diklaim ${p.ratio}, dihitung ${ratio.toFixed(2)}`);
        if (ratio < threshold) bad.push(`${fg} on ${bg}: ${ratio.toFixed(2)}:1 < ${threshold}:1 (${p.size ?? 'normal'})`);
      }
      checks.push(check('X01', 'color-contrast', bad.length ? 'fail' : 'pass',
        bad.length ? bad.join('; ') : `${pairs.length} pasangan kontras terverifikasi ulang dari klaim kontrak`, { rules: ruleMeta('X01') }));
    }
  }

  // X02 — CSS color/background pairs in the same rule (MEDIUM → warn).
  {
    const bad = [];
    let checked = 0;
    for (const r of rules) {
      const d = parseDeclarations(r.declarations);
      const fg = hexIn(resolveValue(d.color ?? '', varMap));
      const bgRaw = d['background-color'] ?? d.background ?? '';
      const bg = hexIn(resolveValue(bgRaw, varMap));
      if (!fg || !bg) continue;
      checked++;
      const ratio = contrastRatio(fg, bg);
      if (ratio === null) continue;
      const threshold = isLargeText(d) ? 3 : 4.5;
      if (ratio < threshold) bad.push(`${r.selector}: ${fg} on ${bg} = ${ratio.toFixed(2)}:1 < ${threshold}:1`);
    }
    checks.push(check('X02', 'color-accessible-pairs', bad.length ? 'warn' : 'pass',
      bad.length ? bad.slice(0, 8).join('; ') + (bad.length > 8 ? ` (+${bad.length - 8} lagi)` : '') : `${checked} pasangan warna CSS memenuhi AA`, { rules: ruleMeta('X02') }));
  }

  // X03 — focus states (CRITICAL).
  {
    let visible = 0;
    let onlyNone = 0;
    for (const r of rules) {
      if (!/:(focus-visible|focus)\b/.test(r.selector)) continue;
      const d = parseDeclarations(r.declarations);
      const outline = (d.outline ?? '').trim();
      if ((outline && outline !== 'none' && outline !== '0') || d['box-shadow']) visible++;
      else if (outline === 'none' || outline === '0') onlyNone++;
    }
    checks.push(check('X03', 'focus-states', visible > 0 ? 'pass' : 'fail',
      visible > 0 ? `${visible} aturan :focus(-visible) dengan outline/box-shadow terlihat` : 'tidak ada focus ring terlihat di CSS', { rules: ruleMeta('X03') }));
  }

  // X04 — alt text (CRITICAL).
  {
    const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)];
    const missing = [];
    const empty = [];
    for (const m of imgs) {
      const attrs = m[1];
      const alt = attrs.match(/\balt="([^"]*)"/i) ?? attrs.match(/\balt='([^']*)'/i);
      if (!alt) missing.push((attrs.match(/\bsrc="([^"]*)"/i)?.[1] ?? '(tanpa src)').slice(0, 60));
      else if (alt[1].trim() === '') empty.push((attrs.match(/\bsrc="([^"]*)"/i)?.[1] ?? '(tanpa src)').slice(0, 60));
    }
    const status = missing.length > 0 ? 'fail' : empty.length > 0 ? 'warn' : 'pass';
    checks.push(check('X04', 'alt-text', status,
      missing.length ? `${missing.length} <img> tanpa alt: ${missing.slice(0, 3).join(', ')}`
        : empty.length ? `${empty.length} <img> dengan alt kosong (dekoratif? verifikasi manual): ${empty.slice(0, 3).join(', ')}`
        : `${imgs.length} <img>, semua punya alt deskriptif`, { rules: ruleMeta('X04') }));
  }

  // X05 — aria labels for icon-only controls (CRITICAL).
  {
    const bad = [];
    const re = /<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const attrs = m[2];
      const inner = visibleText(m[3]);
      const hasName = inner.trim() !== '' || /\baria-label\s*=|\baria-labelledby\s*=|\btitle\s*=/.test(attrs);
      if (!hasName) {
        const cls = attrs.match(/\bclass="([^"]*)"/i)?.[1] ?? '(tanpa class)';
        bad.push(`<${m[1]} class="${cls.slice(0, 40)}"> tanpa nama aksesibel`);
      }
    }
    checks.push(check('X05', 'aria-labels', bad.length ? 'fail' : 'pass',
      bad.length ? bad.slice(0, 5).join('; ') : 'semua tombol/tautan punya nama aksesibel (teks/aria-label/title)', { rules: ruleMeta('X05') }));
  }

  // X06 — skip link (CRITICAL).
  {
    const skip = /<a\b[^>]*class="[^"]*skip-link[^"]*"[^>]*>/i.test(html)
      || /<a\b[^>]*href="#[^"]*"[^>]*>\s*(Lewati|Skip)/i.test(html);
    checks.push(check('X06', 'skip-links', skip ? 'pass' : 'fail',
      skip ? 'skip link ke konten utama ada' : 'tidak ada skip link — pengguna keyboard harus Tab melewati seluruh header', { rules: ruleMeta('X06') }));
  }

  // X07 — heading hierarchy (CRITICAL).
  {
    const heads = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
    const h1 = heads.filter((h) => h === 1).length;
    let jump = null;
    for (let i = 1; i < heads.length; i++) {
      if (heads[i] > heads[i - 1] + 1) { jump = `h${heads[i - 1]} → h${heads[i]}`; break; }
    }
    const ok = h1 === 1 && !jump;
    checks.push(check('X07', 'heading-hierarchy', ok ? 'pass' : 'fail',
      ok ? `${heads.length} heading, H1 tepat 1, tanpa lompat level`
        : [h1 !== 1 ? `H1 berjumlah ${h1} (harus 1)` : null, jump ? `lompat level: ${jump}` : null].filter(Boolean).join('; '), { rules: ruleMeta('X07') }));
  }

  // X09 — one primary action per section (HIGH).
  {
    const sections = html.split(/(?=<section\b)/i).slice(1);
    const bad = [];
    let total = 0;
    for (const sec of sections) {
      const name = sec.match(/<section\b[^>]*class="([^"]*)"/i)?.[1]?.split(/\s+/)[0] ?? '(tanpa class)';
      const filled = [...sec.matchAll(/<(?:a|button)\b[^>]*class="[^"]*\bcta\b[^"]*"[^>]*>/gi)];
      total += filled.length;
      if (filled.length > 1) bad.push(`section .${name}: ${filled.length} CTA primer terisi`);
    }
    checks.push(check('X09', 'primary-action', bad.length ? 'fail' : 'pass',
      bad.length ? bad.join('; ') : `${total} CTA primer terisi di ${sections.length} section, maks 1 per section`, { rules: ruleMeta('X09') }));
  }

  // X10 — no emoji icons (HIGH).
  {
    const bad = containsEmoji(text);
    checks.push(check('X10', 'no-emoji-icons', bad ? 'fail' : 'pass',
      bad ? 'teks terlihat mengandung emoji — pakai ikon SVG, bukan emoji' : 'tidak ada emoji di teks terlihat', { rules: ruleMeta('X10') }));
  }

  // X11 — tabular numbers (MEDIUM → warn).
  {
    const hasTnum = rules.some((r) => {
      const d = parseDeclarations(r.declarations);
      return /tnum/.test(d['font-feature-settings'] ?? '') || /tabular-nums/.test(d['font-variant-numeric'] ?? '');
    });
    checks.push(check('X11', 'number-tabular', hasTnum ? 'pass' : 'warn',
      hasTnum ? 'angka tabular (tnum/tabular-nums) dipakai' : 'tidak ada font-feature-settings tnum — kolom harga/angka bisa goyang saat berubah', { rules: ruleMeta('X11') }));
  }

  // X12 — line length (HIGH).
  {
    const maxChars = contract?.spacing?.maxLineLengthChars;
    if (maxChars === undefined) {
      checks.push(check('X12', 'line-length', 'not_verified', 'kontrak tidak mendeklarasikan spacing.maxLineLengthChars', { rules: ruleMeta('X12') }));
    } else {
      checks.push(check('X12', 'line-length', maxChars <= 75 ? 'pass' : 'fail',
        `maxLineLengthChars kontrak: ${maxChars} (batas 75)`, { rules: ruleMeta('X12') }));
    }
  }

  // X13 — viewport meta (HIGH).
  {
    const meta = html.match(/<meta\b[^>]*name=["']viewport["'][^>]*>/i)?.[0] ?? '';
    const content = meta.match(/content=["']([^"']*)["']/i)?.[1] ?? '';
    const disablesZoom = /user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b/.test(content);
    const ok = /width\s*=\s*device-width/.test(content) && !disablesZoom;
    checks.push(check('X13', 'viewport-meta', ok ? 'pass' : 'fail',
      meta ? (disablesZoom ? 'viewport menonaktifkan zoom — dilarang' : `viewport: ${content}`) : 'tidak ada <meta name="viewport">', { rules: ruleMeta('X13') }));
  }

  // X15 — viewport units (HIGH).
  {
    const css = rules.map((r) => r.declarations).join('\n');
    const bad = (css.match(/100vh\b/g) ?? []).length;
    checks.push(check('X15', 'viewport-units', bad ? 'fail' : 'pass',
      bad ? `${bad}× 100vh — pakai 100dvh/min-h-dvh agar tidak tertutup UI browser mobile` : 'tidak ada 100vh', { rules: ruleMeta('X15') }));
  }

  // X17 — image optimization (HIGH): lazy fails, format warns.
  {
    const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)];
    const noLazy = [];
    imgs.forEach((m, i) => {
      const attrs = m[1];
      const isHero = i === 0 || /\bfetchpriority\s*=\s*["']high["']/i.test(attrs);
      if (!isHero && !/\bloading\s*=\s*["']lazy["']/i.test(attrs)) {
        noLazy.push((attrs.match(/\bsrc="([^"]*)"/i)?.[1] ?? '(tanpa src)').slice(0, 50));
      }
    });
    const modern = imgs.some((m) => /\.(webp|avif)\b/i.test(m[1]) || /\bsrcset=/i.test(m[1]));
    const status = noLazy.length > 0 ? 'fail' : !modern && imgs.length > 0 ? 'warn' : 'pass';
    checks.push(check('X17', 'image-optimization', status,
      noLazy.length ? `${noLazy.length} gambar non-hero tanpa loading=lazy: ${noLazy.slice(0, 3).join(', ')}`
        : !modern && imgs.length > 0 ? `${imgs.length} gambar, tidak ada WebP/AVIF/srcset — lazy OK, format belum optimal`
        : `${imgs.length} gambar: lazy + format modern OK`, { rules: ruleMeta('X17') }));
  }

  // X18 — image dimensions (HIGH).
  {
    const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)];
    const bad = imgs.filter((m) => !(/\bwidth\s*=/.test(m[1]) && /\bheight\s*=/.test(m[1])))
      .map((m) => (m[1].match(/\bsrc="([^"]*)"/i)?.[1] ?? '(tanpa src)').slice(0, 50));
    checks.push(check('X18', 'image-dimension', bad.length ? 'fail' : 'pass',
      bad.length ? `${bad.length} <img> tanpa width+height (layout shift): ${bad.slice(0, 3).join(', ')}` : `${imgs.length} <img> punya width+height`, { rules: ruleMeta('X18') }));
  }

  // X19 — reduced motion (CRITICAL).
  {
    const has = rules.some((r) => r.media?.includes('prefers-reduced-motion'));
    checks.push(check('X19', 'reduced-motion', has ? 'pass' : 'fail',
      has ? '@media (prefers-reduced-motion: reduce) ada' : 'tidak ada aturan prefers-reduced-motion — animasi tidak bisa dimatikan pengguna', { rules: ruleMeta('X19') }));
  }

  // X20 — semantic color (MEDIUM → warn). Overlap W2 F01, different thing.
  {
    const bad = [];
    for (const r of rules) {
      if (r.selector === ':root') continue;
      const hexes = [...r.declarations.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g)];
      if (hexes.length > 0) bad.push(`${r.selector}: ${hexes.map((h) => h[0]).slice(0, 3).join(', ')}`);
    }
    checks.push(check('X20', 'color-semantic', bad.length ? 'warn' : 'pass',
      bad.length ? `${bad.length} aturan komponen memakai hex mentah (bukan var(--…)): ${bad.slice(0, 3).join('; ')}` : 'komponen memakai var(--…) semua — tidak ada hex mentah di luar :root', { rules: ruleMeta('X20'), overlap: 'W2 hallmark F01 memeriksa CONTRACT mendeklarasikan token; X20 memeriksa CSS hasil build memakai var, bukan hex — keduanya tetap jalan.' }));
  }

  // X21 — spacing scale 4pt (HIGH).
  {
    const bad = [];
    for (const r of rules) {
      const d = parseDeclarations(r.declarations);
      for (const prop of ['margin', 'padding', 'gap', 'row-gap', 'column-gap']) {
        const v = d[prop];
        if (!v) continue;
        for (const m of v.matchAll(/(-?[\d.]+)px/g)) {
          const n = Number(m[1]);
          if (n === 0 || Math.abs(n) === 1) continue; // 0 dan offset 1px bukan skala spacing
          if (n < 0) continue; // nilai negatif = offset posisi, bukan spacing
          if (n % 4 !== 0) bad.push(`${r.selector} ${prop}: ${v} (ada ${n}px)`);
        }
      }
    }
    const uniq = [...new Set(bad)];
    checks.push(check('X21', 'spacing-scale', uniq.length ? 'fail' : 'pass',
      uniq.length ? `${uniq.length} nilai spacing bukan kelipatan 4pt: ${uniq.slice(0, 6).join('; ')}${uniq.length > 6 ? ` (+${uniq.length - 6} lagi)` : ''}` : 'margin/padding/gap semua kelipatan 4pt', { rules: ruleMeta('X21') }));
  }

  // X22 — z-index management (HIGH).
  {
    const values = [];
    for (const r of rules) {
      const d = parseDeclarations(r.declarations);
      if (d['z-index'] !== undefined) {
        const n = Number(d['z-index']);
        if (!Number.isNaN(n)) values.push(n);
      }
    }
    const distinct = [...new Set(values)];
    const max = values.length ? Math.max(...values) : 0;
    const status = max >= 1000 || distinct.length > 10 ? 'fail' : distinct.length > 5 || max > 100 ? 'warn' : 'pass';
    checks.push(check('X22', 'z-index-management', status,
      values.length === 0 ? 'tidak ada z-index — tidak ada lapisan bertumpuk'
        : `z-index: ${distinct.sort((a, b) => a - b).join(', ')} (maks ${max}, ${distinct.length} nilai berbeda)`, { rules: ruleMeta('X22') }));
  }

  // X23 / X24 — forms (conditional).
  {
    const inputs = [...html.matchAll(/<input\b([^>]*)>/gi)];
    const realInputs = inputs.filter((m) => !/\btype\s*=\s*["'](?:hidden|submit|button)["']/i.test(m[1]));
    if (realInputs.length === 0) {
      checks.push(check('X23', 'input-labels', 'na', 'tidak ada <form>/<input> — cek tidak berlaku', { rules: ruleMeta('X23') }));
      checks.push(check('X24', 'error-placement', 'na', 'tidak ada <form> — cek tidak berlaku', { rules: ruleMeta('X24') }));
    } else {
      const labelFors = new Set([...html.matchAll(/<label\b[^>]*\bfor\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]));
      const bad = [];
      for (const m of realInputs) {
        const attrs = m[1];
        const id = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
        const hasLabel = (id && labelFors.has(id)) || /\baria-label\s*=|\baria-labelledby\s*=/.test(attrs);
        if (!hasLabel) bad.push(`<input ${attrs.slice(0, 60)}> tanpa label`);
      }
      checks.push(check('X23', 'input-labels', bad.length ? 'fail' : 'pass',
        bad.length ? bad.slice(0, 4).join('; ') : `${realInputs.length} input, semua punya label (for/aria-label)`, { rules: ruleMeta('X23') }));
      const hasErrorWiring = /aria-describedby|aria-invalid|class="[^"]*\berror\b/.test(html);
      checks.push(check('X24', 'error-placement', hasErrorWiring ? 'pass' : 'warn',
        hasErrorWiring ? 'error wiring ada (aria-describedby/aria-invalid/.error)' : 'form ada tapi tidak ada error wiring yang terlihat — verifikasi manual penempatan error di bawah field', { rules: ruleMeta('X24') }));
    }
  }

  // X25 — tap delay (CRITICAL, calibrated: viewport width=device-width
  // already removes the 300ms delay in modern browsers).
  {
    const hasTouchAction = rules.some((r) => {
      const d = parseDeclarations(r.declarations);
      return /manipulation/.test(d['touch-action'] ?? '');
    });
    const meta = html.match(/<meta\b[^>]*name=["']viewport["'][^>]*>/i)?.[0] ?? '';
    const viewportOk = /width\s*=\s*device-width/.test(meta);
    checks.push(check('X25', 'tap-delay', hasTouchAction || viewportOk ? 'pass' : 'fail',
      hasTouchAction ? 'touch-action: manipulation ada'
        : viewportOk ? 'tanpa touch-action, tapi viewport width=device-width sudah menghapus delay 300ms di browser modern'
        : 'tidak ada touch-action: manipulation dan viewport tidak menonaktifkan delay', { rules: ruleMeta('X25') }));
  }

  // X26 — font loading (HIGH).
  {
    const hasWebfont = /fonts\.googleapis|@font-face/.test(html) || rules.some((r) => r.selector.startsWith('@font-face'));
    if (!hasWebfont) {
      checks.push(check('X26', 'font-loading', 'na', 'tidak ada webfont — cek tidak berlaku', { rules: ruleMeta('X26') }));
    } else {
      const swap = /display=swap/.test(html) || rules.some((r) => {
        if (!r.selector.startsWith('@font-face')) return false;
        return /swap|optional/.test(parseDeclarations(r.declarations)['font-display'] ?? '');
      });
      checks.push(check('X26', 'font-loading', swap ? 'pass' : 'warn',
        swap ? 'font-display: swap (display=swap) — tidak ada FOIT' : 'webfont tanpa font-display: swap — teks bisa tak terlihat saat font dimuat', { rules: ruleMeta('X26') }));
    }
  }

  // X27 — dark-mode pairing via tokens.json (HIGH).
  {
    const tokensFile = tokensPath ?? (existsSync(join(site.siteDir, 'tokens.json')) ? join(site.siteDir, 'tokens.json') : null);
    if (!tokensFile) {
      checks.push(check('X27', 'dark-mode-pairing', 'not_verified', 'tidak ada tokens.json (--tokens atau <site>/tokens.json) — tema terang tidak bisa diverifikasi', { rules: ruleMeta('X27') }));
    } else {
      let tokens;
      try { tokens = JSON.parse(readFileSync(tokensFile, 'utf8')); } catch { tokens = null; }
      if (!tokens) {
        checks.push(check('X27', 'dark-mode-pairing', 'fail', `tokens.json tidak bisa dibaca: ${tokensFile}`, { rules: ruleMeta('X27') }));
      } else {
        const light = tokens?.color?.light ?? null;
        const prim = tokens?.color?.primitive ?? {};
        const resolveRef = (v) => {
          const m = /^\{color\.primitive\.([^}]+)\}$/.exec(String(v ?? ''));
          return m ? prim[m[1]]?.$value ?? null : null;
        };
        if (!light?.background || !light?.text) {
          checks.push(check('X27', 'dark-mode-pairing', 'fail', 'tokens.json tidak punya color.light (background+text) — tema terang belum diturunkan', { rules: ruleMeta('X27') }));
        } else {
          const fg = resolveRef(light.text.$value);
          const bg = resolveRef(light.background.$value);
          const ratio = fg && bg ? contrastRatio(fg, bg) : null;
          checks.push(check('X27', 'dark-mode-pairing', ratio !== null && ratio >= 4.5 ? 'pass' : 'fail',
            ratio !== null ? `tema terang: text ${fg} on background ${bg} = ${ratio.toFixed(2)}:1` : 'tema terang tidak bisa di-resolve ke hex', { rules: ruleMeta('X27') }));
        }
      }
    }
  }

  // X28 — breakpoint consistency (HIGH, calibrated — see header).
  {
    const widths = new Set();
    for (const r of rules) {
      if (!r.media) continue;
      for (const m of r.media.matchAll(/max-width:\s*([\d.]+)px/g)) widths.add(Number(m[1]));
      for (const m of r.media.matchAll(/min-width:\s*([\d.]+)px/g)) widths.add(Number(m[1]));
    }
    const sorted = [...widths].sort((a, b) => a - b);
    const min = sorted[0] ?? null;
    const max = sorted[sorted.length - 1] ?? null;
    const coversMobile = min !== null && min <= 430;
    const coversDesktop = max !== null && max >= 1200;
    const status = sorted.length === 0 ? 'fail' : sorted.length >= 3 && coversMobile && coversDesktop ? 'pass' : sorted.length >= 2 ? 'warn' : 'fail';
    checks.push(check('X28', 'breakpoint-consistency', status,
      sorted.length === 0 ? 'tidak ada media query breakpoint sama sekali'
        : `breakpoint: ${sorted.join(', ')}px${coversMobile && coversDesktop ? ' — mencakup mobile kecil s/d desktop besar' : ' — tidak mencakup 375 dan/atau 1440; verifikasi manual apakah base styles cukup untuk 375 dan 1440 tidak pecah'}`, { rules: ruleMeta('X28') }));
  }

  // X29 — line-height (MEDIUM → warn).
  {
    let lh = null;
    for (const r of rules) {
      if (r.selector === 'body' || r.selector === 'html') {
        const d = parseDeclarations(r.declarations);
        if (d['line-height']) { lh = Number(d['line-height']); break; }
      }
    }
    if (lh === null || Number.isNaN(lh)) {
      checks.push(check('X29', 'line-height', 'warn', 'body tidak mendeklarasikan line-height — nilai browser default (normal ≈ 1.15–1.2) di bawah 1.5', { rules: ruleMeta('X29') }));
    } else {
      checks.push(check('X29', 'line-height', lh >= 1.5 && lh <= 1.75 ? 'pass' : 'warn',
        `body line-height: ${lh} (rentang 1.5–1.75)`, { rules: ruleMeta('X29') }));
    }
  }

  // X30 — duration timing uniformity (MEDIUM → warn). Overlap D6 M09.
  {
    const durations = new Set();
    for (const r of rules) {
      const d = parseDeclarations(r.declarations);
      for (const prop of ['transition', 'animation', 'transition-duration', 'animation-duration']) {
        if (d[prop]) for (const ms of msValues(d[prop])) if (ms > 0) durations.add(ms);
      }
    }
    const sorted = [...durations].sort((a, b) => a - b);
    checks.push(check('X30', 'duration-timing', sorted.length <= 1 ? 'pass' : 'warn',
      sorted.length <= 1 ? (sorted.length ? `satu durasi untuk semua: ${sorted[0]}ms` : 'tidak ada transisi/animasi')
        : `${sorted.length} durasi berbeda: ${sorted.join('ms, ')}ms — aturan pro-max: satu durasi untuk semua (D6 M09 yang berwenang atas motion)`, { rules: ruleMeta('X30'), overlap: 'D6 M09 (qa-motion) memiliki kebijakan motion; X30 hanya memeriksa keseragaman durasi.' }));
  }

  // X31 — number formatting id-ID (LOW → warn).
  {
    const amounts = [...text.matchAll(/Rp\s?([\d.,]+)/g)].map((m) => m[1]);
    const dollars = [...text.matchAll(/\$\s?[\d,]+\.?\d*/g)].map((m) => m[0]);
    const bad = amounts.filter((a) => !/^[\d.]+(,\d{1,2})?$/.test(a) || /,\d{3}/.test(a));
    const status = bad.length || dollars.length ? 'warn' : 'pass';
    checks.push(check('X31', 'number-formatting', status,
      bad.length || dollars.length ? `format bukan id-ID: ${[...bad.map((b) => `Rp${b}`), ...dollars].slice(0, 4).join(', ')} (id-ID: Rp1.500.000)`
        : amounts.length ? `${amounts.length} jumlah Rp berformat id-ID (titik ribuan)` : 'tidak ada jumlah uang di teks terlihat', { rules: ruleMeta('X31') }));
  }

  return checks;
}

// --- Rendered checks (Playwright, 390×844) ------------------------------

async function runRenderedChecks(siteDir) {
  const notVerified = (reason) => [
    check('X08', 'touch-target-size', 'not_verified', reason, { rules: ruleMeta('X08') }),
    check('X14', 'horizontal-scroll', 'not_verified', reason, { rules: ruleMeta('X14') }),
    check('X16', 'readable-font-size', 'not_verified', reason, { rules: ruleMeta('X16') }),
  ];
  let browser;
  let browserOwned = false;
  let page = null;
  try {
    const { chromium } = await import('playwright');
    // Fase 23: pakai browser pool bila ADES_BROWSER_POOL_ENDPOINT diset
    // (orchestrate), kalau tidak launch sendiri seperti dulu.
    const acquired = await acquireBrowser(chromium);
    browser = acquired.browser;
    browserOwned = acquired.owned;
    page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(pathToFileURL(resolve(siteDir, 'index.html')).href, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(300);
    const measured = await page.evaluate((metaClasses) => {
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
      };
      const inText = (el) => !!el.closest('p,li,td,th,dd,figcaption,blockquote');
      const targets = [...document.querySelectorAll('button, a, input, select, textarea, [role="button"]')]
        .filter((el) => visible(el) && !inText(el))
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { tag: el.tagName.toLowerCase(), cls: (el.className.baseVal ?? el.className ?? '').toString().slice(0, 40), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
        });
      // X16 — kalibrasi per jenis situs (docs/qa/site-kind-calibration.md):
      // lantai prosa tetap 16px, tapi teks META (hint form, label meter,
      // catatan, kredit — kelas allowlist tertutup) diukur terpisah dengan
      // lantai absolut 12px (Material: helper text 12sp; M3 lantai 12sp).
      // Dan karena alasan X16 sendiri adalah auto-zoom iOS — yang hanya
      // dipicu input/select/textarea <16px — kontrol form itu diukur juga,
      // tanpa kecuali.
      const metaSel = metaClasses.map((c) => `.${c}`).join(', ');
      const isMeta = (el) => metaSel !== '' && !!el.closest(metaSel);
      const proseSizes = [];
      const metaSizes = [];
      for (const el of document.querySelectorAll('p, li')) {
        if (!visible(el)) continue;
        (isMeta(el) ? metaSizes : proseSizes).push(parseFloat(getComputedStyle(el).fontSize));
      }
      const inputSizes = [...document.querySelectorAll('input:not([type="radio"]):not([type="checkbox"]):not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="file"]):not([type="range"]):not([type="color"]):not([type="image"]), select, textarea')]
        .filter((el) => visible(el))
        .map((el) => parseFloat(getComputedStyle(el).fontSize));
      return {
        targets,
        minBodyFont: proseSizes.length ? Math.min(...proseSizes) : null,
        bodyFontCount: proseSizes.length,
        minMetaFont: metaSizes.length ? Math.min(...metaSizes) : null,
        metaFontCount: metaSizes.length,
        minInputFont: inputSizes.length ? Math.min(...inputSizes) : null,
        inputFontCount: inputSizes.length,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    }, X16_META_CLASSES);
    await page.context().close();
    if (browserOwned) await browser.close();
    const checks = [];
    const tooSmall = measured.targets.filter((t) => t.w < 24 || t.h < 24);
    const smallish = measured.targets.filter((t) => (t.w >= 24 && t.w < 44) || (t.h >= 24 && t.h < 44));
    checks.push(check('X08', 'touch-target-size',
      tooSmall.length ? 'fail' : 'pass',
      tooSmall.length
        ? `${tooSmall.length} target <24px: ${tooSmall.slice(0, 5).map((t) => `<${t.tag} .${t.cls}> ${t.w}×${t.h}`).join('; ')}`
        : `${measured.targets.length} target pointer diukur di 390px, semua ≥24px${smallish.length ? ` — ${smallish.length} di antaranya 24–44px (di bawah rekomendasi Apple/Material 44/48)` : ''}`,
      { rules: ruleMeta('X08') }));
    checks.push(check('X14', 'horizontal-scroll',
      measured.scrollWidth <= measured.innerWidth ? 'pass' : 'fail',
      measured.scrollWidth <= measured.innerWidth
        ? `scrollWidth ${measured.scrollWidth}px ≤ viewport ${measured.innerWidth}px di 390px`
        : `horizontal scroll di 390px: scrollWidth ${measured.scrollWidth}px > viewport ${measured.innerWidth}px`,
      { rules: ruleMeta('X14') }));
    const x16Fails = [];
    if (measured.minBodyFont === null) x16Fails.push('not_verified');
    else if (measured.minBodyFont < X16_PROSE_MIN_PX) x16Fails.push(`font prosa terkecil ${measured.minBodyFont}px dari ${measured.bodyFontCount} elemen (batas ${X16_PROSE_MIN_PX}px)`);
    if (measured.minMetaFont !== null && measured.minMetaFont < X16_META_MIN_PX) x16Fails.push(`font meta terkecil ${measured.minMetaFont}px dari ${measured.metaFontCount} elemen (lantai absolut ${X16_META_MIN_PX}px)`);
    if (measured.minInputFont !== null && measured.minInputFont < X16_PROSE_MIN_PX) x16Fails.push(`font kontrol form terkecil ${measured.minInputFont}px dari ${measured.inputFontCount} elemen (batas ${X16_PROSE_MIN_PX}px — iOS zoom)`);
    checks.push(check('X16', 'readable-font-size',
      x16Fails[0] === 'not_verified' ? 'not_verified' : x16Fails.length ? 'fail' : 'pass',
      measured.minBodyFont === null ? 'tidak ada <p>/<li> terlihat untuk diukur'
        : x16Fails.length ? `font body terkecil di 390px: ${x16Fails.join('; ')}`
          : `font prosa terkecil di 390px: ${measured.minBodyFont}px dari ${measured.bodyFontCount} elemen (batas ${X16_PROSE_MIN_PX}px)`
            + (measured.minMetaFont !== null ? `; meta terkecil ${measured.minMetaFont}px dari ${measured.metaFontCount} elemen (lantai ${X16_META_MIN_PX}px)` : '')
            + (measured.minInputFont !== null ? `; kontrol form terkecil ${measured.minInputFont}px dari ${measured.inputFontCount} elemen` : ''),
      { rules: ruleMeta('X16') }));
    return checks;
  } catch (err) {
    if (page) { try { await page.context().close(); } catch { /* sudah tertutup */ } }
    if (browser && browserOwned) { try { await browser.close(); } catch { /* already closed */ } }
    return notVerified(`browser tidak jalan (${String(err.message ?? err).split('\n')[0]}) — cek render belum diukur`);
  }
}

// --- Main ------------------------------------------------------------------

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const siteDir = argv.find((a) => !a.startsWith('--'));
  const tokensIdx = argv.indexOf('--tokens');
  const tokensPath = tokensIdx >= 0 ? resolve(argv[tokensIdx + 1] ?? '') : null;
  const noRender = argv.includes('--no-render');
  if (!siteDir) {
    console.error('Usage: node scripts/qa-ux-rules.mjs <site-dir> [--tokens <tokens.json>] [--no-render]');
    process.exit(2);
  }
  let site;
  try {
    site = loadSite(resolve(siteDir));
  } catch (err) {
    console.error(`qa-ux-rules: ${err.message}`);
    process.exit(1);
  }
  const staticChecks = runStaticChecks(site, tokensPath);
  let renderedChecks = [];
  if (noRender) {
    renderedChecks = [
      check('X08', 'touch-target-size', 'not_verified', '--no-render: browser sengaja dilewati', { rules: ruleMeta('X08') }),
      check('X14', 'horizontal-scroll', 'not_verified', '--no-render: browser sengaja dilewati', { rules: ruleMeta('X14') }),
      check('X16', 'readable-font-size', 'not_verified', '--no-render: browser sengaja dilewati', { rules: ruleMeta('X16') }),
    ];
  } else {
    renderedChecks = await runRenderedChecks(resolve(siteDir));
  }
  const checks = [...staticChecks, ...renderedChecks].sort((a, b) => a.id.localeCompare(b.id));
  const counts = countByStatus(checks);
  const report = {
    tool: 'qa-ux-rules.mjs (Fase 15C D2 — ui-ux-pro-max-skill)',
    source: 'data/ux-rules.json: 240 aturan dari quick-reference.md (komit 24355cfc); 38 entri terimplementasi sebagai X01–X31',
    site: resolve(siteDir),
    generatedAt: new Date().toISOString(),
    counts,
    verdict: (counts.fail ?? 0) > 0 ? 'FAIL' : 'PASS',
    checks,
  };
  const outPath = writeReport(resolve(siteDir), 'ux-rules.json', report);
  const fails = checks.filter((c) => c.status === 'fail');
  const warns = checks.filter((c) => c.status === 'warn');
  console.log(`UX-RULES ${report.verdict} — ${JSON.stringify(counts)} -> ${outPath}`);
  for (const c of [...fails, ...warns]) {
    console.log(`  ${c.status.toUpperCase().padEnd(4)} ${c.id} ${c.name}: ${c.detail}`);
  }
  process.exit(fails.length > 0 ? 1 : 0);
}
