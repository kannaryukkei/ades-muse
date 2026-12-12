#!/usr/bin/env node
/**
 * qa-skill-rules.mjs — ADES-Muse Fase 19, lapis skill (checker).
 *
 * Menjalankan aturan skill yang checker-nya adalah script ini sendiri
 * (aturan static/regex baru Fase 19 yang belum dimiliki checker lain)
 * atas sebuah site dir, dan menulis qa/skill-rules.json.
 *
 * Semua 250 aturan dari data/skill-rules/*.json dicatat di laporan:
 *   - aturan yang dijalankan script ini: pass / fail / warn / na
 *   - aturan yang dijalankan checker lain (checker bernama lain):
 *     status 'delegated' — vonisnya hidup di laporan checker itu
 *     (qa/<stage>.json), bukan di sini
 *   - aturan manual / tanpa checker: status 'manual' — record kerja
 *     penilai, bukan vonis
 *
 * Aturan baru Fase 19 yang dijalankan di sini (22):
 *   SK-TASTE-19/20/21, SK-HALL-20, SK-UNSL-10/11/12, SK-IMP-11..16,
 *   SK-CCP-01..07, SK-COPY-06, SK-FED-08.
 *
 * Koreksi jujur terhadap data/skill-rules/cc-polymath.json: deskripsi
 * SK-CCP-07 menyebut "8 frasa" tetapi daftarnya berisi 9 frasa
 * (furthermore, moreover, in essence, essentially, fundamentally,
 * ultimately, that being said, however, it is important to). Checker
 * ini memakai ke-9 frasa yang terdaftar; hitungan "8" di deskripsi
 * adalah salah hitung, bukan aturan yang berbeda.
 *
 * Usage: node scripts/qa-skill-rules.mjs <site-dir>
 *   Writes <site>/qa/skill-rules.json. Exit 0 bila tidak ada fail,
 *   1 bila ada fail. Manual/delegated tidak pernah menggagalkan gate.
 */
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadSite, visibleText, wordCount, allCssRules, parseDeclarations,
  pxValues, containsEmoji, check, countByStatus, writeReport,
} from './qa-review-shared.mjs';
import { loadSkillRules } from './skill-rules.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');

// ---------------------------------------------------------------------------
// List bantu (diambil dari SKILL.md upstream yang di-vendor di skills/)
// ---------------------------------------------------------------------------
const CCP_HIGH_RISK = [
  'delve into', 'dive deep into', 'unpack', 'navigate the complexities',
  'in the ever-evolving landscape', "in today's fast-paced world",
  "in today's digital age", 'at the end of the day',
  "it's important to note that", "it's worth noting that",
];
const CCP_BUZZWORDS = [
  'synergistic', 'holistic approach', 'paradigm shift', 'game-changer',
  'revolutionary', 'cutting-edge', 'next-generation', 'world-class',
  'best-in-class', 'leverage', 'utilize', 'empower', 'unlock potential',
  'drive innovation',
];
const CCP_META = [
  /in this (article|post|guide|page|piece)\b[^.!?]{0,60}?\b(will|we)\b/i,
  /this (article|post|guide)\b[^.!?]{0,40}?\bwill\b/i,
  /\bwe will (explore|discuss|cover|look at|delve|dive)\b/i,
  /\bin this (section|part|chapter)\b[^.!?]{0,40}?\bwill\b/i,
  /\bthe purpose of this (article|post|guide)\b/i,
  /\blet'?s (explore|dive|take a look)\b/i,
];
const CCP_HEDGES = [
  'may or may not', 'could potentially', 'might possibly',
  'it appears that', 'it seems that', 'one could argue',
  'some might say', 'to a certain extent', 'generally speaking',
];
const CCP_MEDIUM_RISK = [
  'furthermore', 'moreover', 'in essence', 'essentially',
  'fundamentally', 'ultimately', 'that being said', 'however',
  'it is important to',
];
const CCP_TRANSITIONS = new Set([
  'however', 'furthermore', 'moreover', 'additionally',
  'nevertheless', 'consequently', 'therefore',
]);
const UNSLOP_HYPE = [
  'supercharge', 'seamless', 'unlock', 'magic', 'revolutionize',
  'game-changing',
];
const WEAK_CTAS = [
  'submit', 'sign up', 'learn more', 'click here', 'get started',
];

function countPhrase(text, phrase) {
  const esc = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${esc}\\b`, 'gi');
  return [...text.matchAll(re)].length;
}
function findPhrases(text, phrases) {
  const found = [];
  for (const p of phrases) {
    const n = countPhrase(text, p);
    if (n) found.push(`${p} (${n}x)`);
  }
  return found;
}

// ---------------------------------------------------------------------------
// Cek-cek baru Fase 19
// ---------------------------------------------------------------------------
function checkTaste19(text) {
  const coord = text.match(/-?\d{1,3}\.\d{5,}\s*,\s*-?\d{1,3}\.\d{5,}/);
  if (coord) return check('SK-TASTE-19', 'taste: alamat tanpa koordinat', 'fail', `koordinat desimal di copy: ${coord[0]}`);
  const street = text.match(/\b(Jl\.|Jalan)\s+[A-Z][\w.'-]*/);
  const postcode = text.match(/\b\d{5}\b/);
  if (street || postcode) {
    return check('SK-TASTE-19', 'taste: alamat tanpa koordinat', 'warn',
      `nomor rumah/kode pos terdeteksi (${street?.[0] ?? postcode[0]}) — taste melarang, ADES mengizinkan alamat bisnis lengkap bila brief membutuhkannya`);
  }
  return check('SK-TASTE-19', 'taste: alamat tanpa koordinat', 'pass', 'tanpa koordinat / nomor rumah / kode pos');
}

function checkTaste20(text) {
  const time = text.match(/\b\d{1,2}[:.]\d{2}\b/) ?? text.match(/\bpukul\s+\d/i);
  const phone = text.match(/\b(?:\+62|0)\d{2,3}[- ]?\d{3,4}[- ]?\d{3,4}\b/);
  if (time || phone) {
    return check('SK-TASTE-20', 'taste: tanpa nomor telepon/waktu di copy', 'warn',
      `terdeteksi: ${time?.[0] ?? ''}${time && phone ? ' + ' : ''}${phone?.[0] ?? ''} — kontak WA publik ADES diizinkan; dicatat, bukan vonis`);
  }
  return check('SK-TASTE-20', 'taste: tanpa nomor telepon/waktu di copy', 'pass', 'tanpa waktu/nomor telepon format asli');
}

function checkTaste21(html) {
  const forms = [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/gi)];
  if (!forms.length) return check('SK-TASTE-21', 'taste: form berlabel + tombol kirim', 'na', 'tanpa form');
  const problems = [];
  for (const [, body] of forms) {
    const hasSubmit = /<(button[^>]*type=["']?submit|input[^>]*type=["']?submit)/i.test(body);
    if (!hasSubmit) problems.push('form tanpa tombol submit');
    for (const m of body.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
      const tag = m[0];
      if (/type=["']?(hidden|submit|button)["']?/i.test(tag)) continue;
      const id = tag.match(/\bid=["']?([\w-]+)/i)?.[1];
      const labelled = /aria-label=|aria-labelledby=/.test(tag)
        || (id && new RegExp(`<label[^>]*for=["']?${id}["']?`, 'i').test(html));
      if (!labelled) problems.push(`field tanpa label: ${tag.slice(0, 60)}`);
    }
  }
  if (problems.length) return check('SK-TASTE-21', 'taste: form berlabel + tombol kirim', 'fail', problems.slice(0, 5).join('; '));
  return check('SK-TASTE-21', 'taste: form berlabel + tombol kirim', 'pass', `${forms.length} form, semua field berlabel + ada tombol kirim`);
}

function checkHall20(html) {
  const empty = [...html.matchAll(/<([a-z][\w-]*)[^>]*\bdata-slot="([^"]*)"[^>]*>\s*<\/\1>/gi)];
  if (empty.length > 5) return check('SK-HALL-20', 'hallmark: maks 5 data-slot kosong', 'fail', `${empty.length} data-slot kosong: ${empty.slice(0, 5).map((m) => m[2]).join(', ')}`);
  return check('SK-HALL-20', 'hallmark: maks 5 data-slot kosong', 'pass', `${empty.length} data-slot kosong (maks 5)`);
}

function checkUnsl10(text) {
  const found = findPhrases(text, UNSLOP_HYPE);
  if (found.length) return check('SK-UNSL-10', 'unslop: tanpa kata hype', 'fail', found.join('; '));
  return check('SK-UNSL-10', 'unslop: tanpa kata hype', 'pass', 'tanpa supercharge/seamless/unlock/magic/revolutionize/game-changing');
}

function checkUnsl11(html, text) {
  if (/\bwelcome back\b/i.test(text)) return check('SK-UNSL-11', 'unslop: tanpa sapaan + tanpa seru di UI', 'fail', 'headline sapaan "Welcome back"');
  const ui = [...html.matchAll(/<(h[1-6]|button|a)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => m[2].replace(/<[^>]+>/g, ' '));
  const shouted = ui.filter((t) => t.includes('!'));
  if (shouted.length) return check('SK-UNSL-11', 'unslop: tanpa sapaan + tanpa seru di UI', 'fail', `tanda seru di teks antarmuka: ${shouted.slice(0, 3).map((t) => t.trim().slice(0, 40)).join(' | ')}`);
  return check('SK-UNSL-11', 'unslop: tanpa sapaan + tanpa seru di UI', 'pass',
    'tanpa sapaan; catatan: sub-cek "perubahan selalu berbanding (+12% vs last month)" tidak dijalankan statis');
}

function checkUnsl12(site, html) {
  const problems = [];
  const arb = [...html.matchAll(/class\s*=\s*"[^"]*?[\w-]*-\[(\d+)px\][^"]*"/gi)];
  for (const m of arb) {
    if (Number(m[1]) % 4 !== 0) problems.push(`arbitrary spacing ${m[0].slice(0, 50)} (${m[1]}px bukan kelipatan 4)`);
  }
  for (const rule of allCssRules(site)) {
    // Fase 19 (resume lapis Test): .visually-hidden dikecualikan — margin:-1px
    // adalah bagian baku pola clip a11y (bukan token spasi desain), dan
    // TERBUKTI load-bearing: mengubahnya jadi margin:0 pada v14 menimbulkan
    // 2 MAJOR overlap baru di qa-site (h2 visually-hidden 1px menabrak teks
    // di bawahnya). Aturan 4px-grid menargetkan spasi desain, bukan hack ini.
    if (/\.visually-hidden\b/.test(rule.selector)) continue;
    const decls = parseDeclarations(rule.declarations);
    for (const [prop, value] of Object.entries(decls)) {
      if (!/^(margin|padding)/.test(prop)) continue;
      for (const px of pxValues(value)) {
        if (px % 4 !== 0) problems.push(`${rule.selector} ${prop}: ${px}px bukan kelipatan 4`);
      }
    }
  }
  if (problems.length) return check('SK-UNSL-12', 'unslop: spasi kelipatan skala 4px', 'fail', [...new Set(problems)].slice(0, 5).join('; '));
  return check('SK-UNSL-12', 'unslop: spasi kelipatan skala 4px', 'pass', 'tanpa nilai spasi arbitrer / bukan kelipatan 4px');
}

function checkImp11(site, html) {
  const cssCaps = allCssRules(site).filter((r) => {
    const d = parseDeclarations(r.declarations);
    return /uppercase/.test(d['text-transform'] ?? '') && /^(body|p|\.prose|article|\.content|main)/.test(r.selector.trim());
  });
  if (cssCaps.length) return check('SK-IMP-11', 'impeccable: body all-caps ditolak', 'fail', cssCaps.slice(0, 3).map((r) => r.selector).join(', '));
  const caps = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => m[1].replace(/<[^>]+>/g, '').trim())
    .filter((t) => t.length >= 40 && /[A-Z]/.test(t) && t === t.toUpperCase());
  if (caps.length) return check('SK-IMP-11', 'impeccable: body all-caps ditolak', 'fail', `paragraf all-caps: "${caps[0].slice(0, 60)}…"`);
  return check('SK-IMP-11', 'impeccable: body all-caps ditolak', 'pass', 'tanpa body all-caps');
}

function fontSizePx(value) {
  if (typeof value !== 'string') return null;
  const m = value.match(/([\d.]+)(rem|em|px)/);
  if (!m) return null;
  const n = Number(m[1]);
  return m[2] === 'px' ? n : n * 16;
}

function checkImp12(site) {
  const big = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    const px = fontSizePx(d['font-size'] ?? '');
    if (px !== null && px > 96) big.push(`${rule.selector} ${d['font-size']}`);
  }
  if (big.length) return check('SK-IMP-12', 'impeccable: display maks 6rem', 'fail', big.slice(0, 5).join('; '));
  return check('SK-IMP-12', 'impeccable: display maks 6rem', 'pass', 'tanpa font-size > 6rem (96px)');
}

function checkImp13(site) {
  const chVals = [];
  const pxVals = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    const mw = d['max-width'] ?? '';
    if (!mw || !/^(p|\.prose|article|\.content|main|\.text)/.test(rule.selector.trim())) continue;
    const ch = mw.match(/([\d.]+)ch/);
    if (ch) chVals.push({ selector: rule.selector, v: Number(ch[1]) });
    const px = mw.match(/([\d.]+)px/);
    if (px) pxVals.push({ selector: rule.selector, v: Number(px[1]) });
  }
  const badCh = chVals.filter((x) => x.v < 65 || x.v > 75);
  if (badCh.length) return check('SK-IMP-13', 'impeccable: body measure 65–75ch', 'fail', badCh.slice(0, 3).map((x) => `${x.selector} max-width ${x.v}ch`).join('; '));
  const badPx = pxVals.filter((x) => x.v < 520 || x.v > 600);
  if (badPx.length) {
    return check('SK-IMP-13', 'impeccable: body measure 65–75ch', 'warn',
      `proxy px (1ch ≈ 8px pada 16px): ${badPx.slice(0, 3).map((x) => `${x.selector} ${x.v}px`).join('; ')} — perkiraan, bukan vonis`);
  }
  if (!chVals.length && !pxVals.length) return check('SK-IMP-13', 'impeccable: body measure 65–75ch', 'na', 'tidak ada max-width wadah teks yang bisa dinilai statis');
  return check('SK-IMP-13', 'impeccable: body measure 65–75ch', 'pass', `max-width wadah teks dalam 65–75ch${chVals.length ? '' : ' (proxy px)'}`);
}

function checkImp14(text) {
  const nums = text.match(/\b0[1-9]\b/g);
  if (nums && nums.length) {
    return check('SK-IMP-14', 'impeccable: nomor section hanya bila urutan bermakna', 'warn',
      `label bernomor terdeteksi (${[...new Set(nums)].join(', ')}) — urutan tidak bisa diputuskan statis; penilai memastikan nomor membawa informasi`);
  }
  return check('SK-IMP-14', 'impeccable: nomor section hanya bila urutan bermakna', 'pass', 'tanpa label section bernomor');
}

function checkImp15(html) {
  const bad = [...html.matchAll(/<img\b[^>]*>/gi)].filter((m) => {
    const tag = m[0];
    const src = tag.match(/\bsrc\s*=\s*["']([^"']*)["']/i);
    return !src || !src[1] || src[1].trim() === '#';
  });
  if (bad.length) return check('SK-IMP-15', 'impeccable: tanpa gambar rusak', 'fail', `${bad.length} img tanpa src / src kosong / src '#': ${bad.slice(0, 3).map((m) => m[0].slice(0, 70)).join(' | ')}`);
  return check('SK-IMP-15', 'impeccable: tanpa gambar rusak', 'pass', 'semua img punya src (status 404 butuh render — tidak dicakup)');
}

function checkImp16(site) {
  const sizes = {};
  for (const rule of allCssRules(site)) {
    const sel = rule.selector.trim();
    if (!/^h[123]$/.test(sel)) continue;
    const px = fontSizePx(parseDeclarations(rule.declarations)['font-size'] ?? '');
    if (px !== null) sizes[sel] = px;
  }
  const keys = Object.keys(sizes);
  if (keys.length < 2) return check('SK-IMP-16', 'impeccable: hierarki tipe tidak datar', 'na', `hanya ${keys.length} level heading dengan font-size statis`);
  const vals = keys.map((k) => sizes[k]);
  if (new Set(vals).size === 1) return check('SK-IMP-16', 'impeccable: hierarki tipe tidak datar', 'fail', `h1/h2/h3 berukuran sama (${vals[0]}px)`);
  return check('SK-IMP-16', 'impeccable: hierarki tipe tidak datar', 'pass', keys.map((k) => `${k} ${sizes[k]}px`).join(', '));
}

function checkCcp01(text) {
  const found = findPhrases(text, CCP_HIGH_RISK);
  if (found.length) return check('SK-CCP-01', 'cc-polymath: tanpa frasa high-risk', 'fail', found.join('; '));
  return check('SK-CCP-01', 'cc-polymath: tanpa frasa high-risk', 'pass', 'tanpa frasa high-risk');
}

function checkCcp02(text) {
  const found = findPhrases(text, CCP_BUZZWORDS);
  if (found.length) return check('SK-CCP-02', 'cc-polymath: tanpa buzzword', 'fail', found.join('; '));
  return check('SK-CCP-02', 'cc-polymath: tanpa buzzword', 'pass', 'tanpa buzzword');
}

function checkCcp03(text, html) {
  const found = [];
  for (const re of CCP_META) {
    const m = text.match(re);
    if (m) found.push(m[0].slice(0, 60));
  }
  const firstP = html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1]?.replace(/<[^>]+>/g, '').trim() ?? '';
  if (/^in this\b/i.test(firstP) && /\b(will|we)\b/i.test(firstP)) found.push(`opening meta-commentary: "${firstP.slice(0, 60)}"`);
  if (found.length) return check('SK-CCP-03', 'cc-polymath: tanpa meta-commentary', 'fail', [...new Set(found)].slice(0, 3).join(' | '));
  return check('SK-CCP-03', 'cc-polymath: tanpa meta-commentary', 'pass', 'tanpa pola meta-commentary');
}

function checkCcp04(text) {
  const found = findPhrases(text, CCP_HEDGES);
  if (found.length) return check('SK-CCP-04', 'cc-polymath: tanpa hedge words', 'fail', found.join('; '));
  return check('SK-CCP-04', 'cc-polymath: tanpa hedge words', 'pass', 'tanpa hedge words');
}

function checkCcp05(text) {
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  if (sentences.length < 5) return check('SK-CCP-05', 'cc-polymath: transisi tidak berlebihan', 'na', `hanya ${sentences.length} kalimat — rasio tidak bermakna`);
  const starts = sentences.filter((s) => CCP_TRANSITIONS.has(s.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, '')));
  const ratio = starts.length / sentences.length;
  if (ratio > 0.3) return check('SK-CCP-05', 'cc-polymath: transisi tidak berlebihan', 'fail', `${starts.length}/${sentences.length} kalimat (${Math.round(ratio * 100)}%) diawali kata transisi`);
  return check('SK-CCP-05', 'cc-polymath: transisi tidak berlebihan', 'pass', `${starts.length}/${sentences.length} kalimat diawali transisi`);
}

function ccpScore(text) {
  const words = wordCount(text) || 1;
  const high = CCP_HIGH_RISK.reduce((n, p) => n + countPhrase(text, p), 0);
  const medium = CCP_MEDIUM_RISK.reduce((n, p) => n + countPhrase(text, p), 0);
  const buzz = CCP_BUZZWORDS.reduce((n, p) => n + countPhrase(text, p), 0);
  let meta = 0;
  for (const re of CCP_META) meta += [...text.matchAll(new RegExp(re.source, 'gi'))].length;
  const hedge = CCP_HEDGES.reduce((n, p) => n + countPhrase(text, p), 0);
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const starts = sentences.length >= 5
    ? sentences.filter((s) => CCP_TRANSITIONS.has(s.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, ''))).length : 0;
  const structure = sentences.length >= 5 && starts / sentences.length > 0.3 ? 1 : 0;
  const raw = high * 15 + medium * 8 + buzz * 5 + meta * 10 + hedge * 6 + structure * 20;
  const score = Math.min(100, Math.round((raw * 1000) / words));
  return { score, words, high, medium, buzz, meta, hedge, structure };
}

function checkCcp06(text) {
  const s = ccpScore(text);
  const detail = `skor ${s.score}/100 (per 1000 kata, ${s.words} kata): high-risk ${s.high}, medium ${s.medium}, buzzword ${s.buzz}, meta ${s.meta}, hedge ${s.hedge}, struktur ${s.structure} — band: 0–20 low, 20–40 moderate, 40–60 high, 60+ severe`;
  if (s.score > 50) return check('SK-CCP-06', 'cc-polymath: skor slop', 'fail', `${detail} — auto-reject >50`);
  if (s.score > 20) return check('SK-CCP-06', 'cc-polymath: skor slop', 'warn', `${detail} — review manual >20`);
  return check('SK-CCP-06', 'cc-polymath: skor slop', 'pass', detail);
}

function checkCcp07(text) {
  const found = findPhrases(text, CCP_MEDIUM_RISK);
  if (found.length) return check('SK-CCP-07', 'cc-polymath: frasa medium-risk', 'warn', `${found.join('; ')} — warn, tidak pernah menggagalkan gate`);
  return check('SK-CCP-07', 'cc-polymath: frasa medium-risk', 'pass', 'tanpa frasa medium-risk');
}

function checkCopy06(html) {
  const ctas = [...html.matchAll(/<(button|a)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const weak = ctas.filter((t) => WEAK_CTAS.includes(t.toLowerCase()));
  if (weak.length) return check('SK-COPY-06', 'copywriting: tanpa CTA generik', 'fail', `CTA generik: ${[...new Set(weak)].join(', ')} — formula: [Action Verb] + [What They Get] + [Qualifier]`);
  return check('SK-COPY-06', 'copywriting: tanpa CTA generik', 'pass', `${ctas.length} CTA diperiksa, tanpa yang generik`);
}

function checkFed08(html) {
  const heads = [...html.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi)];
  const flagged = [];
  for (const [, inner] of heads) {
    const m = inner.match(/<(em|strong|span)[^>]*>([^<]*)<\/\1>/i);
    if (m && m[2].trim().split(/\s+/).filter(Boolean).length === 1) flagged.push(`aksen satu kata "${m[2].trim()}"`);
    if (/class="[^"]*label[^"]*"/i.test(inner)) flagged.push('label di dalam headline');
  }
  const labels = [...html.matchAll(/<(?:span|div|p)\b[^>]*class="[^"]*(?:label|eyebrow)[^"]*"[^>]*>([\s\S]*?)<\/(?:span|div|p)>/gi)]
    .map((m) => m[1].replace(/<[^>]+>/g, '').trim())
    .filter((t) => t.length >= 3 && t === t.toUpperCase());
  if (labels.length) flagged.push(`label all-caps: "${labels[0].slice(0, 40)}"`);
  if (flagged.length) return check('SK-FED-08', 'frontend-design: aksen bukan satu kata', 'warn', `${[...new Set(flagged)].slice(0, 3).join('; ')} — warn saja (ADES memakai H1 two-tone per baris, putusan Fase 2)`);
  return check('SK-FED-08', 'frontend-design: aksen bukan satu kata', 'pass', 'tanpa aksen satu kata / label all-caps di headline');
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
const OWN_CHECKS = {
  'SK-TASTE-19': (site, text) => checkTaste19(text),
  'SK-TASTE-20': (site, text) => checkTaste20(text),
  'SK-TASTE-21': (site) => checkTaste21(site.html),
  'SK-HALL-20': (site) => checkHall20(site.html),
  'SK-UNSL-10': (site, text) => checkUnsl10(text),
  'SK-UNSL-11': (site, text) => checkUnsl11(site.html, text),
  'SK-UNSL-12': (site) => checkUnsl12(site, site.html),
  'SK-IMP-11': (site) => checkImp11(site, site.html),
  'SK-IMP-12': (site) => checkImp12(site),
  'SK-IMP-13': (site) => checkImp13(site),
  'SK-IMP-14': (site, text) => checkImp14(text),
  'SK-IMP-15': (site) => checkImp15(site.html),
  'SK-IMP-16': (site) => checkImp16(site),
  'SK-CCP-01': (site, text) => checkCcp01(text),
  'SK-CCP-02': (site, text) => checkCcp02(text),
  'SK-CCP-03': (site, text) => checkCcp03(text, site.html),
  'SK-CCP-04': (site, text) => checkCcp04(text),
  'SK-CCP-05': (site, text) => checkCcp05(text),
  'SK-CCP-06': (site, text) => checkCcp06(text),
  'SK-CCP-07': (site, text) => checkCcp07(text),
  'SK-COPY-06': (site) => checkCopy06(site.html),
  'SK-FED-08': (site) => checkFed08(site.html),
};

export function runSkillRules(siteDir) {
  const site = loadSite(siteDir);
  const text = visibleText(site.html);
  const { rules, errors } = loadSkillRules(REPO_ROOT);
  const checks = [];
  for (const rule of rules) {
    const extra = { slug: rule.slug, checkKind: rule.checkKind, checker: rule.checker, source: rule.source };
    if (OWN_CHECKS[rule.id]) {
      const c = OWN_CHECKS[rule.id](site, text);
      checks.push({ ...c, ...extra });
    } else if (rule.checkKind === 'manual' || rule.checker === null) {
      checks.push(check(rule.id, rule.check.slice(0, 80), 'manual',
        rule.checkKind === 'manual'
          ? 'aturan manual — vonis butuh penilai, bukan vonis mesin'
          : 'aturan static/render tanpa checker — belum executable', extra));
    } else {
      checks.push(check(rule.id, rule.check.slice(0, 80), 'delegated',
        `dijalankan ${rule.checker}${rule.mapsTo ? ` (${rule.mapsTo})` : ''} — vonis di qa/${rule.checker.replace(/^qa-/, '').replace(/\.mjs$/, '')}.json`, extra));
    }
  }
  const counts = countByStatus(checks);
  const ownFails = checks.filter((c) => OWN_CHECKS[c.id] && c.status === 'fail').length;
  const report = {
    tool: 'qa-skill-rules.mjs (Fase 19, lapis skill)',
    siteDir,
    gatePass: ownFails === 0,
    counts,
    ownChecksRun: Object.keys(OWN_CHECKS).length,
    loaderErrors: errors,
    checks,
  };
  writeReport(siteDir, 'skill-rules.json', report);
  return report;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const siteDir = process.argv[2];
  if (!siteDir) {
    console.error('Usage: node scripts/qa-skill-rules.mjs <site-dir>');
    process.exit(2);
  }
  const report = runSkillRules(siteDir);
  const c = report.counts;
  console.log(`skill-rules: ${c.pass ?? 0} pass, ${c.fail ?? 0} fail, ${c.warn ?? 0} warn, ${c.manual ?? 0} manual, ${c.delegated ?? 0} delegated, ${c.na ?? 0} na — ${report.gatePass ? 'PASS' : 'FAIL'}`);
  if (report.loaderErrors.length) {
    console.log(`loader errors: ${report.loaderErrors.length}`);
    for (const e of report.loaderErrors) console.log(`  - ${e}`);
  }
  process.exit(report.gatePass ? 0 : 1);
}
