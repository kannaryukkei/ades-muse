#!/usr/bin/env node
/**
 * qa-copy-seo.mjs — QA copy + SEO (Fase 15 Bagian C, Pekerja 3).
 *
 * Sumber:
 * - copywriting (coreyhaines31/marketingskills, MIT, SKILL.md v2.4.1 +
 *   references/copy-frameworks.md + ai-tells.md — dibaca penuh di Bagian A/B):
 *   AI-tells blacklist, CTA generik terlarang, eyebrow maks 2 tempat,
 *   klaim harus didukung (+ 4 jalan penyelundupan), ration-the-punch.
 * - seo-audit (marketingskills, MIT, SKILL.md v2.3.1 + references
 *   on-page-and-content/technical-seo/title-tags — dibaca penuh):
 *   ambang on-page berangka + peringatan schema-harus-dari-DOM-render.
 *
 * Pengecualian tertulis user (12 Des ~16:45): contoh fiktif ber-label
 * "Contoh — ilustrasi, bukan klien nyata" DIIZINKAN; bukti karangan tanpa
 * label tetap FAIL (itu urusan qa-taste-pregate T09 / hallmark F06 di W2,
 * bukan di sini — skrip ini tidak mem-FAIL-kan contoh berlabel).
 *
 * Usage: node scripts/qa-copy-seo.mjs <site-dir>
 *   Menulis <site-dir>/qa/copy-seo.json. Exit 1 bila ada FAIL.
 */
import { loadSite, check, writeReport, words, stripTags } from './qa-w3-shared.mjs';

const BANNED_CTA = ['submit', 'sign up', 'learn more', 'click here', 'get started',
  'kirim', 'klik di sini', 'pelajari lebih lanjut', 'mulai', 'daftar sekarang'];
const STOCK_OPENERS = [
  /in today'?s fast-paced world/i, /say goodbye to/i, /unlock the power/i,
  /, reimagined\b/i, /di dunia yang serba cepat/i, /ucapkan selamat tinggal/i,
  /buka (kekuatan|potensi)/i, /revolusioner/i,
];
const ABSOLUTE_CLAIMS = [
  /terbaik di (kelasnya|dunia|indonesia)/i, /best-in-class/i, /best in class/i,
  /#\s?1\b/, /\bno\.?\s?1\b/i, /dipercaya banyak/i, /trusted by many/i,
  /tanpa tanding/i, /paling (cepat|murah|bagus|baik) di/i,
];

function sentences(text) {
  return text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
}

export async function run(dir) {
  const site = await loadSite(dir);
  const { html, markup, css, text } = site;
  // Teks copy jualan = seluruh teks KECUALI footer. Footer berisi catatan
  // teknis build ("Tanpa pin, tanpa scrub…", kredit aset) — bukan copy
  // jualan; memindai AI-tells di sana adalah false positive (pelajaran
  // yang sama dicatat W2 untuk T13: footer dikecualikan).
  const copyText = stripTags(markup.replace(/<footer[\s\S]*?<\/footer>/gi, ' '));
  const checks = [];
  const h1s = [...markup.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  const h1 = h1s[0] || '';

  // ---- CP01: AI-tells blacklist (copywriting/ai-tells.md) ----
  const tells = [];
  for (const re of STOCK_OPENERS) { const m = copyText.match(re); if (m) tells.push(`stock opener: "${m[0]}"`); }
  if (/\b(bukan|not just|it's not)\b[^.!?]{0,60}\b(melainkan|tapi|it's)\b/i.test(copyText)) tells.push('contrast reveal ("bukan X, melainkan Y" / "not X, it\'s Y")');
  const negList = sentences(copyText).filter((s) => (s.match(/\b(tanpa|no|tidak ada)\b/gi) || []).length >= 3);
  if (negList.length) tells.push(`daftar negasi ≥3 dalam satu kalimat: "${negList[0].slice(0, 60)}…"`);
  if (/\b(hasilnya|the result|the best part)\s*[?:]/i.test(copyText)) tells.push('self-answered question / colon reveal');
  const h1HasDash = h1.includes('—') || h1.includes('–');
  const ctaTexts = [...markup.matchAll(/<(?:a|button)\b[^>]*>([\s\S]*?)<\/(?:a|button)>/gi)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  const ctaDash = ctaTexts.find((t) => t.includes('—'));
  if (h1HasDash || ctaDash) tells.push(`em dash di short copy (H1/CTA harus nol): "${(h1HasDash ? h1 : ctaDash).slice(0, 60)}"`);
  checks.push(tells.length
    ? check('CP01', 'copywriting', 'fail', `AI-tells ditemukan (${tells.length}): ${tells.join('; ')}`, tells)
    : check('CP01', 'copywriting', 'pass', 'tidak ada pola AI-tells yang terdeteksi'));

  // ---- CP02: CTA generik terlarang + CTA harus tautan/form sungguhan ----
  const badCta = [];
  for (const m of markup.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/(a|button)>/gi)) {
    const label = m[2].replace(/<[^>]+>/g, '').trim().toLowerCase();
    const tag = m[0];
    if (BANNED_CTA.includes(label)) badCta.push(`CTA generik: "${label}"`);
    const href = (tag.match(/href=["']([^"']*)["']/i) || [])[1];
    if (m[1] === 'a' && href && (/^#$/.test(href) || /example\.com/i.test(href) || /tbd/i.test(href))) {
      badCta.push(`CTA bukan tautan sungguhan: "${label}" → ${href}`);
    }
    if (/<button[^>]*disabled/i.test(tag)) badCta.push(`CTA disabled: "${label}"`);
  }
  checks.push(badCta.length
    ? check('CP02', 'copywriting', 'fail', badCta.join('; '), badCta)
    : check('CP02', 'copywriting', 'pass', 'CTA memakai kata kerja + objek, tautan sungguhan, tidak disabled'));

  // ---- CP03: eyebrow hanya di 2 tempat ----
  const eyebrows = (markup.match(/class=["'][^"']*(eyebrow|kicker)[^"']*["']/gi) || []).length;
  checks.push(eyebrows > 2
    ? check('CP03', 'copywriting', 'fail', `eyebrow di ${eyebrows} tempat (maks 2: di atas H1 hero + di feature section)`)
    : check('CP03', 'copywriting', 'pass', `eyebrow di ${eyebrows} tempat (maks 2)`));

  // ---- CP04: klaim absolut harus didukung (angka/bukti di kalimat yang sama) ----
  const badClaims = [];
  for (const s of sentences(copyText)) {
    for (const re of ABSOLUTE_CLAIMS) {
      if (re.test(s) && !/\d/.test(s) && !/contoh/i.test(s)) badClaims.push(`"${s.slice(0, 80)}…"`);
    }
  }
  checks.push(badClaims.length
    ? check('CP04', 'copywriting', 'fail', `klaim absolut tanpa bukti terdekat (${badClaims.length}): ${badClaims[0]}`, badClaims.slice(0, 5))
    : check('CP04', 'copywriting', 'pass', 'tidak ada klaim absolut tanpa angka/bukti di kalimat yang sama'));

  // ---- CP05: ration the punch (1–2 momen punchy per halaman) ----
  const punchy = (text.match(/!/g) || []).length;
  checks.push(punchy > 2
    ? check('CP05', 'copywriting', 'fail', `${punchy} kalimat bertanda seru — maks 2 momen punchy per halaman`)
    : check('CP05', 'copywriting', 'pass', `${punchy} momen punchy (maks 2)`));

  // ---- CP06: three-question gate — butuh penilai manusia (stranger test) ----
  checks.push(check('CP06', 'copywriting', 'manual',
    'three-question gate per baris (bisa dibayangkan? falsifiable? swap test) + decompose-and-lock — tidak bisa diputuskan statik; jalankan sebagai stranger test pada H1/subhead/tiap heading section'));

  // ---- CP07: H1 spesifik (warn) ----
  const h1Specific = /\d/.test(h1) || /\b[A-Z][a-z]+ [A-Z]/.test(h1) || words(h1).length >= 3;
  checks.push(h1Specific
    ? check('CP07', 'copywriting', 'pass', `H1 spesifik: "${h1.slice(0, 60)}"`)
    : check('CP07', 'copywriting', 'warn', `H1 generik (≤2 kata, tanpa angka/nama): "${h1}" — swap test kemungkinan gagal`));

  // ---- SE01: title 50–60 karakter ----
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
  checks.push(!title ? check('SE01', 'seo-audit', 'fail', 'title tidak ada')
    : title.length >= 50 && title.length <= 60 ? check('SE01', 'seo-audit', 'pass', `title ${title.length} karakter`)
    : check('SE01', 'seo-audit', 'fail', `title ${title.length} karakter (ambang 50–60)`));

  // ---- SE02: meta description 150–160 ----
  const meta = (html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i) || [])[1] || '';
  checks.push(!meta ? check('SE02', 'seo-audit', 'fail', 'meta description tidak ada')
    : meta.length >= 150 && meta.length <= 160 ? check('SE02', 'seo-audit', 'pass', `meta description ${meta.length} karakter`)
    : check('SE02', 'seo-audit', 'fail', `meta description ${meta.length} karakter (ambang 150–160)`));

  // ---- SE03: tepat 1 H1 ----
  checks.push(h1s.length === 1 ? check('SE03', 'seo-audit', 'pass', 'tepat 1 H1')
    : check('SE03', 'seo-audit', 'fail', `${h1s.length} H1 (harus tepat 1)`));

  // ---- SE04: keyword di 100 kata pertama ----
  const h1Words = words(h1.toLowerCase().replace(/[^a-z0-9\s]/gi, '')).filter((w) => w.length > 3);
  const first100 = words(text).slice(0, 100).join(' ').toLowerCase();
  const keyword = h1Words[0] || null;
  checks.push(!keyword ? check('SE04', 'seo-audit', 'na', 'tidak ada kata kunci yang bisa diturunkan dari H1')
    : first100.includes(keyword) ? check('SE04', 'seo-audit', 'pass', `keyword "${keyword}" ada di 100 kata pertama`)
    : check('SE04', 'seo-audit', 'fail', `keyword "${keyword}" (dari H1) tidak ada di 100 kata pertama`));

  // ---- SE05: alt semua gambar + nama file deskriptif ----
  const imgs = [...markup.matchAll(/<img[^>]*>/gi)].map((m) => m[0]);
  const badImg = imgs.filter((t) => !/alt=["'][^"']+["']/i.test(t) || /(IMG_|DSC_|Screenshot \d|image\d+\.)/i.test(t));
  checks.push(imgs.length === 0 ? check('SE05', 'seo-audit', 'na', 'tidak ada <img>')
    : badImg.length ? check('SE05', 'seo-audit', 'fail', `${badImg.length}/${imgs.length} gambar tanpa alt deskriptif / nama file generik`, badImg.slice(0, 3))
    : check('SE05', 'seo-audit', 'pass', `${imgs.length} gambar semua ber-alt + nama deskriptif`));

  // ---- SE06: tanpa broken internal link ----
  const ids = new Set([...markup.matchAll(/id=["']([^"']+)["']/gi)].map((m) => m[1]));
  const broken = [];
  for (const m of markup.matchAll(/href=["']#([^"']+)["']/gi)) if (m[1] && !ids.has(m[1])) broken.push(`#${m[1]}`);
  checks.push(broken.length
    ? check('SE06', 'seo-audit', 'fail', `anchor internal rusak: ${broken.join(', ')}`, broken)
    : check('SE06', 'seo-audit', 'pass', 'semua anchor internal menunjuk id yang ada'));

  // ---- SE07: hierarki heading tanpa lompat ----
  const levels = [...markup.matchAll(/<h([1-6])[^>]*>/gi)].map((m) => +m[1]);
  let skip = false;
  for (let i = 1; i < levels.length; i++) if (levels[i] > levels[i - 1] + 1) { skip = true; break; }
  checks.push(skip
    ? check('SE07', 'seo-audit', 'fail', `hierarki heading melompat: ${levels.join('→')}`)
    : check('SE07', 'seo-audit', 'pass', `hierarki heading logis: ${levels.join('→') || 'tanpa heading'}`));

  // ---- SE08: canonical (warn bila absen) ----
  checks.push(/rel=["']canonical["']/i.test(html)
    ? check('SE08', 'seo-audit', 'pass', 'link canonical ada')
    : check('SE08', 'seo-audit', 'warn', 'link canonical tidak ada'));

  // ---- SE09: schema harus dari DOM render (peringatan seo-audit) ----
  const hasJsonLd = /application\/ld\+json/i.test(html);
  checks.push(hasJsonLd
    ? check('SE09', 'seo-audit', 'pass', 'JSON-LD ada di HTML statis — keberadaan di DOM render tetap diverifikasi qa-site (Playwright)')
    : check('SE09', 'seo-audit', 'manual', 'tidak ada JSON-LD di HTML statis — JANGAN klaim "no schema" sebelum cek DOM hasil render (fetch statis tidak bisa mendeteksi JSON-LD yang di-inject JS)'));

  // ---- SE10: E-E-A-T dasar — info kontak ----
  checks.push(/(mailto:|tel:|wa\.me|alamat)/i.test(html)
    ? check('SE10', 'seo-audit', 'pass', 'info kontak (email/tel/WA/alamat) ada')
    : check('SE10', 'seo-audit', 'warn', 'tidak ada info kontak yang terdeteksi (sinyal E-E-A-T lemah)'));

  void css;
  return writeReport(dir, 'copy-seo', 'qa-copy-seo (copywriting + seo-audit)', checks);
}

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/qa-copy-seo.mjs <site-dir>'); process.exit(2); }
process.exitCode = await run(dir);
