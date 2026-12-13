#!/usr/bin/env node
/**
 * qa-taste-pregate.mjs — ADES-Muse Fase 15 Bagian C, tahap D3 (pre-gate).
 *
 * taste-skill (Leonxlnx/taste-skill, MIT, v2.5.1, commit 952435f6) as the
 * deterministic pre-gate that runs BEFORE the hallmark review: its
 * consistency checker (44 named checks, headless Chrome, multi-viewport)
 * + copy-lint (deterministic, ~30 ids) + round gate (3 rounds, waiver
 * max 5 + reason, anti-gaming). One line verdict:
 *   GATE: PASS | FAIL n (round k of max 3)
 *
 * What this script is and is not:
 * - It implements the taste-skill checks that the D3 duel proved
 *   decidable on a v9 build (T01–T14 below). Checks that need the
 *   checker's full 11k-line engine (e.g. pixel-level empty-area
 *   measurement) are recorded as NOT_VERIFIED, never guessed.
 * - Fase 18 ports 10 more consistency ids as T15–T24 (reduced-motion,
 *   heading-order, skip-link, focus-visible, lang, page-meta, img-alt,
 *   a11y-name, tap-size, off-viewport) — 12 → 22 machine checks.
 *   T23/T24 are rendered (Playwright 390px); the other eight are static.
 * - Verdict is binary PASS/FAIL/WARN: passing this gate does NOT mean
 *   the page is good — it means it is not deterministically broken.
 *   Taste-skill itself has no quality gradient ("lolos gate ≠ bagus").
 * - Two taste rules collide with ADES decisions, and both collisions
 *   are resolved EXPLICITLY here, not silently:
 *   (a) H1 must name the category (T03) vs the pinned mood line:
 *       impeccable's "The brief wins" applies — a pinned mood line
 *       (contract hero.copy.kind === 'mood') passes T03 ONLY if the
 *       hero sub-headline names the category AND the first screen
 *       holds a hard fact (T04). v9 fails both halves, so T03 FAILs.
 *   (b) "No invented proof" (T09) vs the user-approved labelled
 *       example: same ADES exception as hallmark F06 — labelled
 *       "Contoh" passes, unlabelled invented proof FAILs.
 *   (c) Hero entrance + dealt moment (T08) vs Fase 14 C-12 (hero
 *       intro removed on purpose): taste-skill demands both. This is
 *       an UNDECIDED conflict — the check FAILs until the operator
 *       decides (require a moment, or drop the rule by decision).
 * - Waivers: qa/taste-waivers.json, max 5, reason >= 12 chars.
 *   Waivers cannot cover a check that itself detects tampering with
 *   the gate (anti-gaming: the waiver file is part of the report, and
 *   a 6th waiver fails the gate outright).
 * - Indonesian adaptations are marked ADES-ADAPT, never presented as
 *   repo rules: the virtue-word and contrast-frame budgets count
 *   Indonesian patterns ("tanpa X", "X, bukan Y"), because the repo's
 *   copy-lint lists are English-only.
 *
 * Usage: node scripts/qa-taste-pregate.mjs <site-dir> [--round k]
 *   Writes <site>/qa/taste-pregate.json. Exit 0 on GATE: PASS, 1 on FAIL.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  loadSite, lineAt, visibleText, wordCount, allCssRules, parseDeclarations,
  scanInventedProof, validateWaiver, loadWaivers, TASTE_WAIVER_MAX,
  check, countByStatus, writeReport,
} from './qa-review-shared.mjs';
import { SECTION_MAX_PX, SECTION_WARN_PX, FORM_SECTION_MAX_PX } from '../src/compiler/site-kind.mjs';
import { acquireBrowser } from './browser-pool.mjs';

export const TASTE_MAX_ROUNDS = 3;

const ID_STOPWORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'dengan', 'adalah', 'atau',
  'ini', 'itu', 'dalam', 'pada', 'sebagai', 'oleh', 'satu', 'para', 'jasa',
  'layanan', 'online', 'seluruh',
]);

const ID_VERBS = new Set([
  'pesan', 'lihat', 'buka', 'chat', 'hubungi', 'daftar', 'beli', 'coba',
  'mulai', 'pelajari', 'unduh', 'kirim', 'tanya', 'jelajahi', 'bandingkan',
  'pilih', 'amankan', 'klaim', 'gabung', 'langganan', 'baca', 'tonton',
  'dengarkan', 'minta', 'dapatkan', 'buat', 'rencanakan',
  'konsultasi', 'cek', 'hitung', 'jadwalkan', 'reservasi',
]);

/** Category content words from the brief's first clause. */
export function categoryWords(contract) {
  const brief = contract?.brief ?? '';
  const first = brief.split(/[,.—–]/)[0] ?? '';
  return first
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((w) => w.length > 2 && !ID_STOPWORDS.has(w));
}

function containsWord(text, words) {
  const low = ` ${text.toLowerCase()} `;
  return words.some((w) => low.includes(` ${w} `) || low.includes(` ${w}s `));
}

function h1Text(site) {
  const m = site.html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  return m ? visibleText(m[1]) : '';
}

function heroSubText(site) {
  const m = site.html.match(/<p\b[^>]*class\s*=\s*"[^"]*hero-sub[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
  return m ? visibleText(m[1]) : '';
}

// ---------------------------------------------------------------------------
// Static checks (T03, T05, T06, T07, T09, T12, T13, T14)
// ---------------------------------------------------------------------------

export const STATIC_CHECKS = [
  {
    id: 'T03', name: 'copy-headline: H1 names the category in 2–8 words',
    run(site) {
      const h1 = h1Text(site);
      const words = h1.split(/\s+/).filter(Boolean);
      const cats = categoryWords(site.contract);
      if (!cats.length) {
        return check('T03', 'H1 names the category (2–8 words)', 'manual',
          'kategori tidak bisa dibaca dari kontrak (brief kosong) — putuskan manual apakah H1 menyebut kategori');
      }
      if (containsWord(h1, cats)) {
        return words.length >= 2 && words.length <= 8
          ? check('T03', 'H1 names the category (2–8 words)', 'pass', `H1 menyebut kategori ("${h1}", ${words.length} kata)`)
          : check('T03', 'H1 names the category (2–8 words)', 'fail', `H1 menyebut kategori tapi ${words.length} kata (harus 2–8)`);
      }
      // "The brief wins": a pinned mood line may stand if the sub-headline
      // names the category AND the first screen holds a hard fact.
      const moodLine = site.contract?.hero?.copy?.kind === 'mood'
        || site.contract?.hero?.copy?.promisesAttested === false;
      if (moodLine) {
        const sub = heroSubText(site);
        const subNamesCategory = containsWord(sub, cats);
        return check('T03', 'H1 names the category (2–8 words)', subNamesCategory ? 'manual' : 'fail',
          subNamesCategory
            ? 'H1 adalah mood line yang di-pin brief ("The brief wins"); sub-headline menyebut kategori — T04 (fakta keras di layar pertama) yang menentukan'
            : `H1 mood line ("${h1}") tidak menyebut kategori, dan sub-headline juga tidak ("${sub.slice(0, 60)}…") — kategori harus muncul di layar pertama`);
      }
      return check('T03', 'H1 names the category (2–8 words)', 'fail',
        `H1 ("${h1}") tidak menyebut kategori (${cats.join('/')}) dalam 2–8 kata`);
    },
  },
  {
    id: 'T05', name: 'copy-two-fragment: at most 2 two-fragment headings',
    run(site) {
      const headings = [...site.html.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi)]
        .map((m) => visibleText(m[1]));
      const twoFragment = headings.filter((h) => {
        const fragments = h.split(/[.!?]\s+/).filter((f) => f.trim().length > 0);
        return fragments.length >= 2;
      });
      return twoFragment.length > 2
        ? check('T05', 'At most 2 two-fragment headings', 'fail',
          `${twoFragment.length} heading dua-fragmen: ${twoFragment.slice(0, 3).map((h) => `"${h}"`).join(', ')} (budget 2)`)
        : check('T05', 'At most 2 two-fragment headings', 'pass', `${twoFragment.length} heading dua-fragmen (budget 2)`);
    },
  },
  {
    id: 'T06', name: 'copy-residue: no copy describing a different version',
    run(site) {
      const footer = site.html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i);
      const footerText = footer ? visibleText(footer[1]) : '';
      // References are checked OUTSIDE the footer: the footer mentioning a
      // filename is the credit itself, not a use of the asset.
      const bodyWithoutFooter = site.html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/i, '');
      const problems = [];
      // Filenames mentioned in credits must be referenced by the page.
      for (const m of footerText.matchAll(/photo-[A-Za-z0-9-]+/g)) {
        if (!bodyWithoutFooter.includes(m[0])) problems.push(`kredit menyebut ${m[0]} tapi file itu tidak direferensikan halaman`);
      }
      // "laptop" hero credit while the hero is not a laptop photo.
      if (/laptop/i.test(footerText) && !/laptop/i.test(bodyWithoutFooter)) {
        problems.push('kredit menyebut foto laptop padahal hero bukan foto laptop');
      }
      return problems.length
        ? check('T06', 'No residue copy', 'fail', problems.join('; '))
        : check('T06', 'No residue copy', 'pass', 'tidak ada copy basi yang terdeteksi (kredit aset cocok dengan halaman)');
    },
  },
  {
    id: 'T07', name: 'Buttons are verb + object, 1–5 words',
    run(site) {
      const labels = [];
      for (const m of site.html.matchAll(/<(button|a)\b[^>]*>([\s\S]*?)<\/(button|a)>/gi)) {
        const text = visibleText(m[2]).trim();
        if (!text) continue;
        if (m[1] === 'a' && !/cta|btn|ghost|button/i.test(m[0].slice(0, m[0].indexOf('>')))) continue;
        labels.push({ text, line: lineAt(site.html, m.index) });
      }
      const fails = [];
      const manuals = [];
      for (const { text, line } of labels) {
        const words = text.split(/\s+/).filter(Boolean);
        if (/\?/.test(text)) {
          fails.push(`"${text}" berbentuk pertanyaan, bukan kata kerja + objek (baris ${line})`);
          continue;
        }
        if (words.length > 5) {
          fails.push(`"${text}" = ${words.length} kata (maks 5, baris ${line})`);
          continue;
        }
        const first = words[0].toLowerCase().replace(/[^a-z]/g, '');
        if (!ID_VERBS.has(first)) manuals.push(`"${text}" — kata pertama "${words[0]}" tidak ada di daftar kata kerja ADES, putuskan manual`);
      }
      if (fails.length) return check('T07', 'Buttons: verb + object, 1–5 words', 'fail', fails.join('; '));
      if (manuals.length) {
        return check('T07', 'Buttons: verb + object, 1–5 words', 'manual', manuals.slice(0, 3).join('; '));
      }
      return check('T07', 'Buttons: verb + object, 1–5 words', 'pass', `${labels.length} label tombol = kata kerja + objek, 1–5 kata`);
    },
  },
  {
    id: 'T09', name: 'No invented proof (labelled "Contoh" allowed)',
    run(site) {
      const { findings, sections } = scanInventedProof(site);
      if (!findings.length) {
        return check('T09', 'No invented proof', 'pass',
          sections.length
            ? 'contoh berlabel "Contoh" diizinkan (pengecualian tertulis ADES); tidak ada bukti karangan tanpa label'
            : 'tidak ada section bukti di halaman');
      }
      return check('T09', 'No invented proof', 'fail',
        `${findings[0].detail} (section "${findings[0].section}")`, { line: findings[0].line });
    },
  },
  {
    id: 'T12', name: 'count-text: page about 900 words at most',
    run(site) {
      const total = wordCount(visibleText(site.html));
      return total > 900
        ? check('T12', 'Page <= ~900 words', 'fail', `${total} kata di halaman (anggaran ~900)`)
        : check('T12', 'Page <= ~900 words', 'pass', `${total} kata di halaman (anggaran ~900)`);
    },
  },
  {
    id: 'T13', name: 'copy-virtue budget: 5 (ADES-ADAPT: "tanpa X")',
    run(site) {
      // Footer credits are build notes, not selling copy — "Tanpa pin"
      // there is a technical note, not a virtue claim.
      const copy = visibleText(site.html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/i, ''));
      const hits = [...copy.matchAll(/\btanpa\s+[a-z]+/gi)].map((m) => m[0].toLowerCase());
      const unique = [...new Set(hits)];
      return hits.length > 5
        ? check('T13', 'Virtue-word budget 5', 'fail', `"tanpa X" muncul ${hits.length}× (${unique.slice(0, 5).join(', ')}) — budget 5`)
        : check('T13', 'Virtue-word budget 5', 'pass', `"tanpa X" muncul ${hits.length}× (budget 5) — ADES-ADAPT dari daftar virtue Inggris repo`);
    },
  },
  {
    id: 'T14', name: 'copy-contrast budget: 5 (ADES-ADAPT: "X, bukan Y" / "dulu, belakangan")',
    run(site) {
      // Contrast FRAMES are positioning devices, counted only in
      // positioning copy (h1/h2 headings + .ledger-name lines). A
      // clarifying "bukan" clause inside body prose ("bukan klien
      // nyata", "bukan foto stok") is honesty, not a frame.
      const positioning = [
        ...site.html.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi),
        ...site.html.matchAll(/<span\b[^>]*class\s*=\s*"[^"]*ledger-name[^"]*"[^>]*>([\s\S]*?)<\/span>/gi),
      ].map((m) => visibleText(m[1]));
      const frames = positioning.filter((s) =>
        /,\s*bukan\s+\w/i.test(s)
        || /\bdulu\b[^.!?]{0,50}\b(belakangan|baru|kemudian)\b/i.test(s)
        || /kenapa bukan/i.test(s));
      return frames.length > 5
        ? check('T14', 'Contrast-frame budget 5', 'fail', `${frames.length} frame kontras (budget 5): ${frames.slice(0, 3).map((f) => `"${f.slice(0, 40)}"`).join(', ')}`)
        : check('T14', 'Contrast-frame budget 5', 'pass', `${frames.length} frame kontras di copy positioning (budget 5) — ADES-ADAPT dari budget contrast Inggris repo`);
    },
  },
  // --- Fase 18: port 10 id consistency termurah (capacity-measurement §3.3).
  {
    id: 'T15', name: 'reduced-motion: motion has a reduced-motion guard',
    run(site) {
      const hasMedia = /@media[^{]*prefers-reduced-motion/.test(site.html);
      const animated = allCssRules(site).filter((r) => /transition|animation/.test(r.declarations)).length;
      if (!animated) return check('T15', 'reduced-motion guard', 'na', 'tidak ada transisi/animasi di halaman');
      return hasMedia
        ? check('T15', 'reduced-motion guard', 'pass', `@media prefers-reduced-motion ditemukan (${animated} aturan transisi/animasi dijaga)`)
        : check('T15', 'reduced-motion guard', 'fail', `${animated} aturan transisi/animasi tanpa @media prefers-reduced-motion`);
    },
  },
  {
    id: 'T16', name: 'heading-order: exactly one h1, no skipped levels',
    run(site) {
      const levels = [...site.html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
      const h1Count = levels.filter((l) => l === 1).length;
      const problems = [];
      if (h1Count !== 1) problems.push(`${h1Count}× <h1> (harus tepat 1)`);
      for (let i = 1; i < levels.length; i++) {
        if (levels[i] > levels[i - 1] + 1) { problems.push(`loncat level h${levels[i - 1]} → h${levels[i]}`); break; }
      }
      return problems.length
        ? check('T16', 'heading-order', 'fail', problems.join('; '))
        : check('T16', 'heading-order', 'pass', `${levels.length} heading, 1× h1, tanpa loncat level`);
    },
  },
  {
    id: 'T17', name: 'skip-link: a skip link to main content exists',
    run(site) {
      const ok = /<a\b[^>]*href\s*=\s*"#(?:main|content|konten)"[^>]*>/i.test(site.html)
        || /class\s*=\s*"[^"]*skip-link[^"]*"/i.test(site.html);
      return ok
        ? check('T17', 'skip-link', 'pass', 'skip link ke konten utama ditemukan')
        : check('T17', 'skip-link', 'fail', 'tidak ada skip link (<a href="#main"> / .skip-link) — keyboard user harus tab melewati seluruh nav');
    },
  },
  {
    id: 'T18', name: 'focus-visible: :focus-visible rule exists in CSS',
    run(site) {
      const ok = allCssRules(site).some((r) => r.selector.includes(':focus-visible'));
      return ok
        ? check('T18', 'focus-visible', 'pass', ':focus-visible ditemukan di CSS')
        : check('T18', 'focus-visible', 'fail', 'tidak ada aturan :focus-visible — fokus keyboard tidak terlihat');
    },
  },
  {
    id: 'T19', name: 'lang: <html lang> is declared',
    run(site) {
      const m = site.html.match(/<html\b[^>]*\blang\s*=\s*"([^"]+)"/i);
      return m
        ? check('T19', 'lang attribute', 'pass', `<html lang="${m[1]}">`)
        : check('T19', 'lang attribute', 'fail', '<html> tanpa atribut lang');
    },
  },
  {
    id: 'T20', name: 'page-meta: <title> + meta description present',
    run(site) {
      const title = (site.html.match(/<title>([\s\S]*?)<\/title>/i) ?? [])[1]?.trim() ?? '';
      const desc = /<meta\b[^>]*name\s*=\s*"description"[^>]*content\s*=\s*"[^"]+"/i.test(site.html);
      const problems = [];
      if (!title) problems.push('tanpa <title>');
      if (!desc) problems.push('tanpa meta description');
      return problems.length
        ? check('T20', 'page-meta', 'fail', problems.join('; '))
        : check('T20', 'page-meta', 'pass', `title "${title.slice(0, 40)}" + meta description ada`);
    },
  },
  {
    id: 'T21', name: 'img-alt: every <img> has a non-empty alt',
    run(site) {
      const imgs = [...site.html.matchAll(/<img\b[^>]*>/gi)];
      const bad = imgs.filter((m) => !/\balt\s*=\s*"[^"]+"/.test(m[0]) || /\balt\s*=\s*""/.test(m[0]));
      if (!imgs.length) return check('T21', 'img-alt', 'na', 'tidak ada <img> di halaman');
      return bad.length
        ? check('T21', 'img-alt', 'fail', `${bad.length}/${imgs.length} <img> tanpa alt non-kosong`)
        : check('T21', 'img-alt', 'pass', `${imgs.length} <img>, semua ber-alt`);
    },
  },
  {
    id: 'T22', name: 'a11y-name: every button/link has an accessible name',
    run(site) {
      const bad = [];
      for (const m of site.html.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/(button|a)>/gi)) {
        const attrs = m[2];
        const text = visibleText(m[3]).trim();
        const labelled = /aria-label\s*=\s*"[^"]+"/i.test(attrs) || /aria-labelledby\s*=\s*"/i.test(attrs) || /title\s*=\s*"[^"]+"/i.test(attrs);
        if (!text && !labelled) bad.push(`<${m[1].toLowerCase()}> tanpa nama (baris ${lineAt(site.html, m.index)})`);
      }
      return bad.length
        ? check('T22', 'a11y-name', 'fail', bad.slice(0, 3).join('; '))
        : check('T22', 'a11y-name', 'pass', 'semua tombol/tautan punya nama aksesibel (teks / aria-label)');
    },
  },
];

// ---------------------------------------------------------------------------
// Rendered checks (Playwright). Exported for tests.
// ---------------------------------------------------------------------------

const HARD_FACT_RE = /(Rp\s?[\d.]+|\d+\s*(%|×|jam|hari|menit|detik|klien|booking|pesanan)|\b\d{4}\b|Indonesia|Jakarta|Surabaya|Bandung|WhatsApp)/i;

/**
 * Measure the render-dependent taste checks. `page` is a Playwright page.
 * Returns { data, checks }.
 */
export async function auditRenderedTaste(page) {
  const data = await page.evaluate(() => {
    const measure = (width, height) => {
      const hero = document.querySelector('.hero') ?? document.querySelector('section');
      const heroRect = hero ? hero.getBoundingClientRect() : null;
      const firstViewportText = [...document.querySelectorAll('body *')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= height && r.width > 0 && el.children.length === 0;
        })
        .map((el) => (el.innerText ?? '').trim())
        .filter(Boolean)
        .join(' ');
      const sections = [...document.querySelectorAll('section')].map((s) => {
        const r = s.getBoundingClientRect();
        return { height: r.height, top: r.top, hasForm: !!s.querySelector('form') };
      });
      const primaryCta = document.querySelector('.hero .cta, .hero a[href*="wa.me"]');
      const ctaHref = primaryCta ? primaryCta.getAttribute('href') : null;
      const ctaLabel = primaryCta ? (primaryCta.innerText ?? '').trim() : null;
      const ctasInFirstViewport = [...document.querySelectorAll('a, button')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          if (!(r.top >= 0 && r.bottom <= height)) return false;
          const href = el.getAttribute('href');
          const label = (el.innerText ?? '').trim();
          return (ctaHref && href === ctaHref) || (ctaLabel && label === ctaLabel);
        }).length;
      // One-section rule: how much of the second section peeks into the
      // first viewport.
      const secondTop = sections[1] ? sections[1].top : null;
      const peekPx = secondTop !== null ? Math.max(0, height - secondTop) : 0;
      // Fase 18 (T23/T24): smallest interactive target + elements that
      // stick out past the viewport edge (measured, not guessed).
      // Measured against the ACTUAL viewport (window.innerWidth), not
      // the passed width — measure() is called for both widths in one
      // evaluate, and only the call matching the live viewport is
      // meaningful for these two checks (the CLI keeps T23/T24 from
      // the run whose viewport matches, like T01/T04).
      const vw = window.innerWidth;
      const tapTargets = [...document.querySelectorAll('button, input, select, summary, a.cta, a.btn, a.ghost, a[class*="btn"]')]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { w: r.width, h: r.height, label: (el.innerText ?? el.getAttribute('aria-label') ?? el.tagName).trim().slice(0, 30) };
        })
        .filter((t) => t.w > 0 && t.h > 0);
      const smallestTap = tapTargets.length
        ? tapTargets.reduce((a, b) => (Math.min(a.w, a.h) <= Math.min(b.w, b.h) ? a : b))
        : null;
      const offViewportEls = [...document.querySelectorAll('body *')]
        .filter((el) => {
          if (el === document.body || el === document.documentElement) return false;
          // Intentionally off-screen: skip link / visually-hidden.
          const cls = typeof el.className === 'string' ? el.className : '';
          if (/\b(skip-link|visually-hidden|sr-only)\b/.test(cls)) return false;
          if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return false;
          const r = el.getBoundingClientRect();
          if (!(r.width > 0 && (r.right > vw + 1 || r.left < -1))) return false;
          // Clipped by an overflow-hidden/clip ancestor (horizontal
          // scroll container, body overflow-x: clip, decorative
          // bleed) = not lost content: the page does not overflow and
          // the element is reachable by design (scroll) or invisible
          // by design. Only UNCLIPPED overhang counts.
          let par = el.parentElement;
          while (par) {
            const o = getComputedStyle(par);
            if (o.overflowX === 'hidden' || o.overflowX === 'clip') return false;
            par = par.parentElement;
          }
          return true;
        });
      const offViewport = offViewportEls.slice(0, 3)
        .map((el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''}`);
      return {
        heroBottom: heroRect ? heroRect.bottom : null,
        viewportHeight: height,
        firstViewportText,
        sections,
        ctasInFirstViewport,
        peekPx,
        smallestTap,
        offViewportCount: offViewportEls.length,
        offViewport,
      };
    };
    return { at1440: measure(1440, 900), at390: measure(390, 844) };
  });
  const checks = [];
  for (const [label, m] of [['1440x900', data.at1440], ['390x844', data.at390]]) {
    if (m.heroBottom === null) continue;
    const diff = Math.abs(m.heroBottom - m.viewportHeight);
    checks.push(diff <= 1
      ? check(`T01-${label}`, `hero-screen: hero ends at the fold (${label})`, 'pass', `hero berakhir ${Math.round(m.heroBottom)}px vs fold ${m.viewportHeight}px`)
      : check(`T01-${label}`, `hero-screen: hero ends at the fold (${label})`, 'fail', `hero berakhir ${Math.round(m.heroBottom)}px, fold ${m.viewportHeight}px (selisih ${Math.round(diff)}px, toleransi ±1px)`));
  }
  // T02 — kalibrasi per jenis situs (docs/qa/site-kind-calibration.md):
  // section biasa maks 1320px (band warn 708–1320px); section yang memuat
  // <form> boleh sampai 1800px (2 viewport) karena satu <form> adalah satu
  // unit interaksi yang tidak bisa dipecah jadi dua section. Form >1800px
  // tetap FAIL.
  const tall = data.at1440.sections
    .map((s, i) => ({ i, h: s.height, cap: s.hasForm ? FORM_SECTION_MAX_PX : SECTION_MAX_PX }))
    .filter((s) => s.h > s.cap);
  const mid = data.at1440.sections.filter((s) => !s.hasForm && s.height > SECTION_WARN_PX && s.height <= SECTION_MAX_PX).length;
  checks.push(tall.length
    ? check('T02', `section-height: no section taller than ${SECTION_MAX_PX}px (form: ${FORM_SECTION_MAX_PX}px)`, 'fail',
      `${tall.length} section >batas di 1440 (section ke-${tall.map((s) => s.i + 1).join(', ')}, batas ${tall.map((s) => s.cap).join('/')}px) — pecah jadi dua section`)
    : check('T02', `section-height: no section taller than ${SECTION_MAX_PX}px (form: ${FORM_SECTION_MAX_PX}px)`, mid ? 'warn' : 'pass',
      mid ? `${mid} section di 708–1320px ("no height fits": potong ke 708 atau pecah jadi dua)` : 'semua section <=708px atau <=1320px dengan tinggi satu layar (section form <=1800px)'));
  for (const [label, m] of [['1440', data.at1440], ['390', data.at390]]) {
    const hasFact = HARD_FACT_RE.test(m.firstViewportText);
    checks.push(hasFact
      ? check(`T04-${label}`, `copy-fact: first screen holds one hard fact (${label})`, 'pass', 'layar pertama memuat fakta keras (angka/tempat/harga/tanggal)')
      : check(`T04-${label}`, `copy-fact: first screen holds one hard fact (${label})`, 'fail', 'layar pertama tanpa satu pun fakta keras (angka, tempat, harga, tanggal)'));
  }
  const maxCtas = Math.max(data.at1440.ctasInFirstViewport, data.at390.ctasInFirstViewport);
  checks.push(maxCtas > 2
    ? check('T10', 'action-repeat: main action at most 2x per screen', 'fail', `aksi utama muncul ${maxCtas}× di satu layar (maks 2)`)
    : check('T10', 'action-repeat: main action at most 2x per screen', 'pass', `aksi utama muncul ${maxCtas}× per layar (maks 2)`));
  const peek = data.at1440.peekPx;
  checks.push(peek <= 8
    ? check('T11', 'one-section: a screen shows one section', 'pass', `section kedua hanya mengintip ${Math.round(peek)}px (maks 8px)`)
    : check('T11', 'one-section: a screen shows one section', 'warn', `section kedua mengintip ${Math.round(peek)}px (maks 8px; 24px = WARN)`));
  // Fase 18 (T23/T24): rendered — tap target at 390px, off-viewport at
  // both viewports. data.at390 is only meaningful when the live viewport
  // IS 390px (run 2); the CLI keeps the -390 records from run 2 only,
  // like T01-390/T04-390.
  const tap = data.at390.smallestTap;
  if (!tap) {
    checks.push(check('T23-390', 'tap-size: interactive targets >= 44px (390)', 'na', 'tidak ada target interaktif yang terukur di 390px'));
  } else {
    const minSide = Math.min(tap.w, tap.h);
    checks.push(minSide >= 44
      ? check('T23-390', 'tap-size: interactive targets >= 44px (390)', 'pass', `target terkecil ${Math.round(tap.w)}×${Math.round(tap.h)}px ("${tap.label}") di 390px`)
      : minSide >= 24
        ? check('T23-390', 'tap-size: interactive targets >= 44px (390)', 'warn', `target terkecil ${Math.round(tap.w)}×${Math.round(tap.h)}px ("${tap.label}") — di bawah 44px, di atas lantai WCAG 24px`)
        : check('T23-390', 'tap-size: interactive targets >= 44px (390)', 'fail', `target terkecil ${Math.round(tap.w)}×${Math.round(tap.h)}px ("${tap.label}") — di bawah lantai 24px`));
  }
  for (const [label, m] of [['1440x900', data.at1440], ['390x844', data.at390]]) {
    checks.push(m.offViewportCount === 0
      ? check(`T24-${label}`, `off-viewport: no element sticks past the viewport edge (${label})`, 'pass', `tidak ada elemen melewati tepi viewport di ${label}`)
      : check(`T24-${label}`, `off-viewport: no element sticks past the viewport edge (${label})`, 'fail', `${m.offViewportCount} elemen melewati tepi viewport (${m.offViewport.join(', ')})`));
  }
  return { data, checks };
}

// ---------------------------------------------------------------------------
// Runner + CLI
// ---------------------------------------------------------------------------

export function runTasteStatic(siteDir) {
  const site = loadSite(siteDir);
  const checks = STATIC_CHECKS.map((c) => {
    try {
      return c.run(site);
    } catch (err) {
      return check(c.id, c.name, 'manual', `cek gagal dijalankan: ${err.message}`);
    }
  });
  // T08 (hero-enter + dealt moment) — static half: contract declarations.
  // Fase 15C (merge): the dealt moment is recognised in EITHER shape —
  // motion.moment (the shape this checker was written against) OR the
  // top-level contract.moments array that apply-direction.mjs (D1) writes.
  // This is an alignment with the D1 contract shape, not a loosening: a
  // dealt moment must still exist in the contract or the render.
  // KONFLIK D3 #3 DIPUTUS (merge): Fase 14 C-12 removed the hero intro,
  // but the D1 direction deal re-introduces ONE dealt moment + hero
  // entrance as the page's bold element — v10 declares both, so T08 is
  // satisfiable without waiving anything.
  const hasHeroIntro = Boolean(site.contract?.motion?.heroIntro)
    || /data-enter/.test(site.html);
  const hasMoment = Boolean(site.contract?.motion?.moment)
    || (Array.isArray(site.contract?.moments) && site.contract.moments.length > 0)
    || /data-moment/.test(site.html);
  if (!hasHeroIntro || !hasMoment) {
    const missing = [!hasHeroIntro && 'hero entrance (motion.heroIntro / data-enter)', !hasMoment && 'dealt moment (motion.moment / contract.moments / data-moment)'].filter(Boolean).join(' + ');
    checks.push(check('T08', 'hero-enter + one dealt moment', 'fail',
      `tidak ada ${missing} — WARN yang dinaikkan gate jadi FAIL. Putuskan sebagai keputusan operator, jangan di-waive diam-diam`));
  } else {
    checks.push(check('T08', 'hero-enter + one dealt moment', 'pass', 'hero entrance + satu dealt moment dideklarasikan'));
  }
  return { site, checks };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const siteDir = argv.find((a) => !a.startsWith('--'));
  const roundIdx = argv.indexOf('--round');
  const round = roundIdx >= 0 ? Number(argv[roundIdx + 1] ?? 1) : 1;
  if (!siteDir) {
    console.error('Usage: node scripts/qa-taste-pregate.mjs <site-dir> [--round k]');
    process.exit(2);
  }
  if (!Number.isInteger(round) || round < 1 || round > TASTE_MAX_ROUNDS) {
    console.error(`--round harus 1–${TASTE_MAX_ROUNDS}`);
    process.exit(2);
  }
  const { checks: staticChecks } = runTasteStatic(siteDir);
  let renderedChecks = [];
  try {
    const { chromium } = await import('playwright');
    // Fase 23: pakai browser pool bila ADES_BROWSER_POOL_ENDPOINT diset
    // (orchestrate), kalau tidak launch sendiri seperti dulu. Pool tidak
    // ditutup pemakai (owned=false) — hanya page/context-nya yang ditutup.
    const { browser, owned } = await acquireBrowser(chromium);
    let page = null;
    try {
      page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await page.goto(pathToFileURL(resolve(siteDir, 'index.html')).href, { waitUntil: 'load', timeout: 30000 });
      const r1440 = await auditRenderedTaste(page);
      renderedChecks = r1440.checks;
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(300);
      const r390 = await auditRenderedTaste(page);
      // The 390 run re-measures everything; keep only its 390-specific
      // records (T01-390x844, T04-390, T23-390, T24-390x844) to avoid
      // double counting — the 1440 records stay from the first run.
      renderedChecks = [
        ...renderedChecks.filter((c) => !c.id.startsWith('T01-390') && !c.id.startsWith('T04-390') && !c.id.startsWith('T23-390') && !c.id.startsWith('T24-390')),
        ...r390.checks.filter((c) => c.id.startsWith('T01-390') || c.id.startsWith('T04-390') || c.id.startsWith('T23-390') || c.id.startsWith('T24-390')),
      ];
    } finally {
      // Tutup page/context sendiri; browser pool (bila dipakai) tetap
      // hidup untuk stage berikutnya — hanya browser milik sendiri yang
      // ditutup di sini.
      if (page) { try { await page.context().close(); } catch { /* sudah tertutup */ } }
      if (owned) { try { await browser.close(); } catch { /* sudah tertutup */ } }
    }
  } catch (err) {
    console.error(`rendered audit tidak jalan (${err.message.split('\n')[0]}) — cek render jadi NOT_VERIFIED`);
    renderedChecks = [
      check('T01', 'hero-screen (rendered)', 'not_verified', 'browser tidak jalan — hero-at-fold belum diukur'),
      check('T02', 'section-height (rendered)', 'not_verified', 'browser tidak jalan'),
      check('T04', 'copy-fact (rendered)', 'not_verified', 'browser tidak jalan'),
      check('T10', 'action-repeat (rendered)', 'not_verified', 'browser tidak jalan'),
      check('T11', 'one-section (rendered)', 'not_verified', 'browser tidak jalan'),
      check('T23-390', 'tap-size (rendered)', 'not_verified', 'browser tidak jalan'),
      check('T24-1440x900', 'off-viewport (rendered)', 'not_verified', 'browser tidak jalan'),
      check('T24-390x844', 'off-viewport (rendered)', 'not_verified', 'browser tidak jalan'),
    ];
  }

  let checks = [...staticChecks, ...renderedChecks];
  let waivers = [];
  try {
    waivers = loadWaivers(siteDir, 'taste-waivers.json');
  } catch (err) {
    console.error(`taste-waivers.json tidak bisa dibaca: ${err.message}`);
    process.exit(2);
  }
  const applied = [];
  const rejected = [];
  if (waivers.length > TASTE_WAIVER_MAX) {
    rejected.push({ waiver: '(seluruh file)', errors: [`${waivers.length} waiver melebihi maks ${TASTE_WAIVER_MAX} — tidak ada waiver yang dipakai`] });
  } else {
    for (const w of waivers) {
      const v = validateWaiver(w, { kind: 'taste', floorIds: [] });
      if (!v.ok) rejected.push({ waiver: w, errors: v.errors });
      else applied.push(w);
    }
  }
  checks = checks.map((c) => {
    if (c.status !== 'fail') return c;
    const w = applied.find((x) => x.gate === c.id);
    return w ? { ...c, status: 'pass', detail: `${c.detail} — DIIZINKAN waiver: ${w.reason}`, waived: true } : c;
  });
  const counts = countByStatus(checks);
  const fails = checks.filter((c) => c.status === 'fail');
  const notVerified = checks.filter((c) => c.status === 'not_verified');
  const gate = fails.length === 0 && notVerified.length === 0 ? 'PASS' : 'FAIL';
  const report = {
    tool: 'qa-taste-pregate.mjs',
    stage: 'D3-pregate',
    source: { repo: 'Leonxlnx/taste-skill', version: '2.5.1', commit: '952435f6', license: 'MIT' },
    site: siteDir,
    gate: `GATE: ${gate} ${fails.length} (round ${round} of max ${TASTE_MAX_ROUNDS})`,
    gatePass: gate === 'PASS',
    round,
    counts,
    waivers: { applied, rejected },
    checks,
  };
  const outPath = writeReport(siteDir, 'taste-pregate.json', report);
  console.log(`\n${report.gate}`);
  for (const c of fails) console.log(`  FAIL ${c.id}: ${c.detail.slice(0, 160)}`);
  for (const c of checks.filter((x) => x.status === 'warn')) console.log(`  WARN ${c.id}: ${c.detail.slice(0, 160)}`);
  for (const c of notVerified) console.log(`  NOT_VERIFIED ${c.id}: ${c.detail.slice(0, 120)}`);
  if (round < TASTE_MAX_ROUNDS && gate === 'FAIL') {
    console.log(`  Perbaiki lalu jalankan lagi dengan --round ${round + 1}.`);
  }
  console.log(`Report: ${outPath}`);
  process.exit(gate === 'PASS' ? 0 : 1);
}
