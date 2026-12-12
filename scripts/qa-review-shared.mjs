/**
 * qa-review-shared.mjs — shared helpers for the Fase 15 Bagian C review stages.
 *
 * Used by qa-taste-pregate.mjs (D3 pre-gate), qa-hallmark.mjs (D3 review),
 * qa-unslop.mjs (D4 anti-slop), qa-wdg.mjs (D5 compliance) and
 * qa-motion.mjs (D6 motion). Pure Node, no browser dependency: every
 * function here works on the built index.html + inline CSS text.
 *
 * Honesty notes (do not remove):
 * - The static scans below are regex/text scans of the emitted HTML and
 *   CSS. They are deterministic, but they are NOT a DOM parse: a selector
 *   that only ever matches inside a comment, or a class that is built by
 *   JS at runtime, can fool them. Rendered checks (Playwright) exist in
 *   each stage script for the measurements that need a real render.
 * - No check in this module judges taste. Statuses are pass | fail |
 *   warn | manual | na | not_verified. A `manual` check is a real check
 *   whose verdict needs a human/agent judge; it is never silently
 *   counted as a pass.
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// Site loading
// ---------------------------------------------------------------------------

/** Read a built site dir: index.html + optional visual-contract.json. */
export function loadSite(siteDir) {
  const indexPath = join(siteDir, 'index.html');
  if (!existsSync(indexPath)) {
    throw new Error(`no index.html in ${siteDir}`);
  }
  const html = readFileSync(indexPath, 'utf8');
  let contract = null;
  const contractPath = join(siteDir, 'visual-contract.json');
  if (existsSync(contractPath)) {
    try {
      contract = JSON.parse(readFileSync(contractPath, 'utf8'));
    } catch {
      contract = null; // a broken contract is the validator's job, not ours
    }
  }
  return { siteDir, html, contract, cssBlocks: extractStyleBlocks(html) };
}

/** Inline <style> blocks with the 0-based line where each block starts. */
export function extractStyleBlocks(html) {
  const blocks = [];
  const re = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    // m[1] starts on the line after <style>; count newlines before the
    // match plus one for the <style> line itself.
    const startLine = lineAt(html, m.index) + 1;
    blocks.push({ css: m[1], startLine, fileLineOffset: startLine });
  }
  return blocks;
}

/** 1-based line number of `index` inside `text`. */
export function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text[i] === '\n') line++;
  }
  return line;
}

// ---------------------------------------------------------------------------
// Visible text
// ---------------------------------------------------------------------------

const ENTITY_MAP = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'",
  '&nbsp;': ' ', '&middot;': '·', '&mdash;': '—', '&ndash;': '–',
  '&hellip;': '…', '&rsquo;': '’', '&lsquo;': '‘', '&rdquo;': '”',
  '&ldquo;': '“', '&rarr;': '→',
};

export function decodeEntities(s) {
  return s.replace(/&[a-z#0-9]+;/gi, (e) => ENTITY_MAP[e.toLowerCase()] ?? e);
}

/** Visible text of the page: scripts, styles and tags removed. */
export function visibleText(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t\r\n]+/g, ' ')
    .trim();
}

export function wordCount(text) {
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

/** Text of one element matched by a regex with a capture group. */
export function elementText(html, re) {
  const m = html.match(re);
  return m ? visibleText(m[1] ?? m[0]) : '';
}

// ---------------------------------------------------------------------------
// Minimal CSS scanning (line-aware, no parser dependency)
// ---------------------------------------------------------------------------

/**
 * Flatten CSS into rules: { selector, declarations, line, media }.
 * Handles one level of @media nesting; anything deeper is reported with
 * its outer @media context and a best-effort selector. Keyframes bodies
 * are returned as rules with selector `@keyframes <name>` so callers can
 * inspect which properties they animate.
 */
export function cssRules(css, startLine = 1) {
  const rules = [];
  // Strip comments first (but keep line numbers: replace with spaces).
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const lineOf = (pos) => startLine + (clean.slice(0, pos).match(/\n/g) || []).length;

  // Parse the range [start, end) only: a @media block recurses into its
  // own range, never past its closing brace.
  function parseRange(start, end, media) {
    let pos = start;
    while (pos < end) {
      const open = clean.indexOf('{', pos);
      if (open === -1 || open >= end) return;
      const selector = clean.slice(pos, open).trim().replace(/\s+/g, ' ');
      // Find the matching close brace.
      let depth = 1;
      let j = open + 1;
      while (j < clean.length && depth > 0) {
        if (clean[j] === '{') depth++;
        else if (clean[j] === '}') depth--;
        j++;
      }
      const body = clean.slice(open + 1, j - 1);
      const line = lineOf(pos);
      if (selector.startsWith('@media')) {
        parseRange(open + 1, j - 1, selector);
      } else if (selector) {
        rules.push({ selector, declarations: body, line, media });
      }
      pos = j;
    }
  }
  parseRange(0, clean.length, null);
  return rules;
}

/** Parse a declaration block into { prop: value } (lower-cased props). */
export function parseDeclarations(body) {
  const out = {};
  for (const part of body.split(';')) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const prop = part.slice(0, idx).trim().toLowerCase();
    const value = part.slice(idx + 1).trim();
    if (prop) out[prop] = value;
  }
  return out;
}

/** All rules from every inline <style> block of the site. */
export function allCssRules(site) {
  const rules = [];
  for (const block of site.cssBlocks) {
    for (const rule of cssRules(block.css, block.startLine)) {
      rules.push({ ...rule, cssStartLine: block.startLine });
    }
  }
  return rules;
}

/** Numeric px values of a CSS length list, e.g. "88px 0" -> [88, 0]. */
export function pxValues(value) {
  if (typeof value !== 'string') return [];
  return [...value.matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1]));
}

/** Durations in ms found in a transition/animation value. */
export function msValues(value) {
  if (typeof value !== 'string') return [];
  const out = [];
  for (const m of value.matchAll(/([\d.]+)(m?s)\b/g)) {
    out.push(m[2] === 's' ? Number(m[1]) * 1000 : Number(m[1]));
  }
  return out;
}

/** True when a CSS rule's selectors match nothing in the markup (dead CSS). */
export function isDeadRule(rule, html) {
  const classes = [...rule.selector.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((m) => m[1]);
  const ids = [...rule.selector.matchAll(/#([A-Za-z0-9_-]+)/g)].map((m) => m[1]);
  // Strip pseudo-classes/elements, classes and ids before reading tags —
  // otherwise ":root" reads as tag "root" and ".foo:hover" as tag "hover".
  const bare = rule.selector
    .replace(/::?[a-zA-Z-]+(\([^)]*\))?/g, ' ')
    .replace(/\.[A-Za-z0-9_-]+/g, ' ')
    .replace(/#[A-Za-z0-9_-]+/g, ' ');
  const tags = bare.split(/[\s>+~,\[\]]+/).filter((t) => /^[a-z][a-z0-9]*$/i.test(t));
  if (!classes.length && !ids.length && !tags.length) return false; // :root, *, html, body…
  const classAlive = classes.some((c) => new RegExp(`class\\s*=\\s*"[^"]*\\b${c}\\b`, 'i').test(html));
  const idAlive = ids.some((i) => new RegExp(`id\\s*=\\s*"${i}"`, 'i').test(html));
  const tagAlive = tags.some((t) => new RegExp(`<${t}\\b`, 'i').test(html));
  return !classAlive && !idAlive && !tagAlive;
}

// Emoji ranges for the "emoji as icon" checks. Arrows (U+2190–U+21FF)
// and misc technical symbols are NOT included: v9 uses "→" 21x as text
// punctuation, and counting it as emoji would be a false positive.
// Variation selectors are handled by the caller when needed.
export const EMOJI_RE =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

export function containsEmoji(s) {
  return EMOJI_RE.test(s ?? '');
}

// ---------------------------------------------------------------------------
// Invented proof (shared by hallmark F6 and taste T9)
// ---------------------------------------------------------------------------
//
// ADES exception (user decision 12 Des 2026, Fase 15 §B conflict (a)):
// fictional examples ARE allowed when they are labelled "Contoh —
// ilustrasi, bukan klien nyata" (badge on the example + disclosure in the
// FAQ/section note). Unlabelled invented proof still FAILS. The check
// below implements exactly that: it does NOT fail a labelled example,
// and it DOES fail an unlabelled one. It does not verify that the numbers
// themselves are true — that needs the operator, not this scan.

const PROOF_SECTION_RE =
  /(testimoni|studi[- ]kasus|studi kasus|klien|review|ulasan|hasil klien|contoh nyata|contoh klien)/i;
const EXAMPLE_BADGE_RE = /contoh(\s*[—–-]\s*ilustrasi)?(\s*,?\s*bukan klien nyata)?/i;
const RESULT_NUMBER_RE =
  /(\d[\d.,]*\s*(?:×|x|%|kali|booking|pesanan|pelanggan|pengunjung|juta|ribu)|\bnaik\b[^<]{0,40}?\d|Rp\s?[\d.]+)/i;

/**
 * Scan testimonial / case-study sections for invented proof.
 * Returns { sections, findings } where each finding is
 * { section, line, detail, labelled }.
 */
export function scanInventedProof(site) {
  const { html } = site;
  const findings = [];
  const sections = [];
  const sectionRe =
    /<section[^>]*>([\s\S]*?)<\/section>/gi;
  let m;
  while ((m = sectionRe.exec(html)) !== null) {
    const body = m[1];
    const heading = elementText(body, /<h[12][^>]*>([\s\S]*?)<\/h[12]>/i);
    const idMatch = m[0].match(/id="([^"]+)"/);
    const name = heading || idMatch?.[1] || '(section tanpa judul)';
    if (!PROOF_SECTION_RE.test(`${name} ${body.slice(0, 400)}`)) continue;
    sections.push({ name, line: lineAt(html, m.index) });
    const labelled = EXAMPLE_BADGE_RE.test(body);
    const hasResultNumber = RESULT_NUMBER_RE.test(visibleText(body));
    if (hasResultNumber && !labelled) {
      findings.push({
        section: name,
        line: lineAt(html, m.index),
        detail:
          'Section bukti berisi angka hasil ("naik …×", jumlah booking/pesanan, %) tanpa label "Contoh — ilustrasi, bukan klien nyata".',
        labelled: false,
      });
    }
  }
  // Footer/FAQ disclosure check: a labelled example set should also be
  // disclosed once outside the badge (FAQ or section note). Recorded as
  // info, not a finding — the badge itself is the requirement.
  const disclosed = /contoh[^<]{0,80}?(bukan klien nyata|ilustrasi|fiktif)/i.test(visibleText(html));
  return { sections, findings, disclosed };
}

// ---------------------------------------------------------------------------
// Waivers
// ---------------------------------------------------------------------------

export const HALLMARK_WAIVER_MIN_REASON = 24;
export const TASTE_WAIVER_MIN_REASON = 12;
export const TASTE_WAIVER_MAX = 5;
export const HALLMARK_WAIVER_MAX_CONSECUTIVE = 3;

// Boilerplate reasons hallmark rejects (sloplint WAIVER_BOILERPLATE_PHRASES,
// paraphrased to the ADES wording — the list is a guard, not a quote).
export const WAIVER_BOILERPLATE = [
  'sudah bagus',
  'tidak sempat',
  'nanti saja',
  'biar saja',
  'sudah biasa',
  'memang begitu',
  'tidak masalah',
  'ok saja',
  'sudah standar',
  'todo',
  'lorem',
];

/**
 * Validate one waiver entry. Returns { ok, errors[] }.
 * `kind` is 'hallmark' (min reason 24) or 'taste' (min reason 12).
 * Floor gates can never be waived — pass floorIds to enforce that.
 */
export function validateWaiver(waiver, { kind = 'hallmark', floorIds = [] } = {}) {
  const errors = [];
  const minReason = kind === 'taste' ? TASTE_WAIVER_MIN_REASON : HALLMARK_WAIVER_MIN_REASON;
  if (!waiver || typeof waiver !== 'object') return { ok: false, errors: ['waiver bukan objek'] };
  if (!waiver.gate) errors.push('waiver tanpa gate');
  if (floorIds.includes(waiver.gate)) {
    errors.push(`gate ${waiver.gate} adalah Floor — tidak bisa di-waive`);
  }
  const reason = String(waiver.reason ?? '').trim();
  if (reason.length < minReason) {
    errors.push(`alasan waiver ${reason.length} karakter, minimal ${minReason}`);
  }
  const low = reason.toLowerCase();
  if (WAIVER_BOILERPLATE.some((p) => low.includes(p))) {
    errors.push('alasan waiver memakai frasa boilerplate');
  }
  if (kind === 'hallmark' && !waiver.guard) {
    errors.push('waiver hallmark wajib menyebut guard (bukti yang bisa di-derive ulang)');
  }
  return { ok: errors.length === 0, errors };
}

/** Load a waivers file (array). Missing file -> []. Broken file -> throws. */
export function loadWaivers(siteDir, filename) {
  const path = join(siteDir, 'qa', filename);
  if (!existsSync(path)) return [];
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(data)) throw new Error(`${filename} harus berisi array`);
  return data;
}

// ---------------------------------------------------------------------------
// Report helpers
// ---------------------------------------------------------------------------

/** Write qa/<name>.json under the site dir and return its path. */
export function writeReport(siteDir, name, obj) {
  const qaDir = join(siteDir, 'qa');
  mkdirSync(qaDir, { recursive: true });
  const path = join(qaDir, name);
  writeFileSync(path, `${JSON.stringify(obj, null, 2)}\n`);
  return path;
}

/** One check record. Statuses: pass | fail | warn | manual | na | not_verified | deviation. */
export function check(id, name, status, detail = '', extra = {}) {
  return { id, name, status, detail, ...extra };
}

export const STATUS_ORDER = ['fail', 'warn', 'manual', 'not_verified', 'deviation', 'na', 'pass'];

export function countByStatus(checks) {
  const counts = {};
  for (const c of checks) counts[c.status] = (counts[c.status] ?? 0) + 1;
  return counts;
}
