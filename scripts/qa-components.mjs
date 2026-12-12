#!/usr/bin/env node
/**
 * qa-components.mjs — QA sistem komponen + ikon + font (Fase 15 Bagian C, Pekerja 3).
 *
 * Sumber:
 * - shadcn-ui (MIT; 62 komponen new-york-v4 dibaca di Bagian A/B):
 *   sistem varian cva (variant × size + defaultVariants), token semantik
 *   (tanpa hex mentah), data-slot/data-variant, focus-visible ring 3px,
 *   disabled terlihat, asChild+Slot, anatomi Card 7 bagian.
 * - radix-primitives (MIT): primitif unstyled = perilaku vs tampilan;
 *   data-state open/closed; FAQ = Accordion; Radio Group = pilihan eksklusif.
 * - daisyui (MIT): token alternatif (radius tombol 10px, badge pill,
 *   tombol 3rem); SATU sistem komponen per proyek — jangan campur shadcn.
 * - lucide (ISC; 2.184 SVG + metadata dibaca): SVG 24×24, stroke
 *   currentColor width 2, round caps; 16px di Button / 12px di Badge;
 *   tanpa emoji. tabler-icons (MIT, 6.500+ ikon) = cadangan; satu set
 *   ikon per proyek.
 * - google-fonts (OFL-1.1 per keluarga; METADATA.pb dibaca): maks 2
 *   keluarga per situs; utamakan variable font; tiap keluarga wajib OFL.
 *
 * Usage: node scripts/qa-components.mjs <site-dir>
 *   Menulis <site-dir>/qa/components.json. Exit 1 bila ada FAIL.
 */
import { loadSite, check, writeReport } from './qa-w3-shared.mjs';

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;

export async function run(dir) {
  const site = await loadSite(dir);
  const { html, markup, css, text } = site;
  const checks = [];

  // ---- CM01: satu sistem komponen per proyek (shadcn vs daisyui) ----
  const shadcnMarks = (markup.match(/data-slot=["'][^"']+["']/gi) || []).length
    + (css.match(/--(primary|primary-foreground|muted-foreground|destructive|accent|ring|card)(:|\s)/g) || []).length;
  const daisyMarks = (markup.match(/class=["'][^"']*\b(btn|badge|card|input|select|tabs|modal|drawer|navbar|footer)\b[^"']*["']/gi) || [])
    .filter((c) => /\bbtn-(primary|secondary|ghost|outline)\b|\bbadge-(primary|secondary|accent)\b|\bcard-(body|title|actions)\b/.test(c)).length;
  checks.push(shadcnMarks > 0 && daisyMarks > 0
    ? check('CM01', 'shadcn-ui+daisyui', 'fail', `dua sistem komponen tercampur (shadcn ${shadcnMarks} penanda, daisyUI ${daisyMarks}) — satu sistem per proyek`)
    : check('CM01', 'shadcn-ui+daisyui', 'pass', shadcnMarks > 0 ? `sistem komponen: shadcn (${shadcnMarks} penanda)` : daisyMarks > 0 ? `sistem komponen: daisyUI (${daisyMarks} penanda)` : 'tidak ada penanda sistem komponen pihak ketiga (komponen native ADES)'));

  // ---- CM02: focus-visible + disabled wajib di tiap kontrol interaktif ----
  const hasFocusVisible = /:focus-visible/.test(css);
  const hasDisabled = /:disabled/.test(css) || /\[aria-disabled/.test(css);
  checks.push(hasFocusVisible && hasDisabled
    ? check('CM02', 'shadcn-ui', 'pass', 'CSS punya :focus-visible dan :disabled')
    : check('CM02', 'shadcn-ui', 'fail', `:focus-visible ${hasFocusVisible ? 'ada' : 'HILANG'}; :disabled ${hasDisabled ? 'ada' : 'HILANG'} — tiap kontrol interaktif wajib keduanya (ring 3px + state disabled terlihat)`));

  // ---- CM03: larangan emoji sebagai ikon ----
  const textNoScripts = text;
  const emojis = [...textNoScripts.matchAll(EMOJI_RE)].map((m) => m[0]);
  const uniqueEmojis = [...new Set(emojis)];
  checks.push(uniqueEmojis.length
    ? check('CM03', 'lucide', 'fail', `emoji dipakai sebagai ikon/teks: ${uniqueEmojis.slice(0, 8).join(' ')} (${emojis.length} kemunculan) — ikon harus inline SVG gaya Lucide`, uniqueEmojis)
    : check('CM03', 'lucide', 'pass', 'tidak ada emoji di teks halaman'));

  // ---- CM04: ikon inline SVG 24×24, stroke currentColor width 2 ----
  const svgs = [...markup.matchAll(/<svg[^>]*>/gi)].map((m) => m[0]);
  const badSvg = svgs.filter((s) => !/viewBox=["']0 0 24 24["']/.test(s) || !/stroke=["']currentColor["']/i.test(s) || !/stroke-width=["']2["']/.test(s));
  checks.push(svgs.length === 0 ? check('CM04', 'lucide', 'na', 'tidak ada <svg> inline')
    : badSvg.length ? check('CM04', 'lucide', 'warn', `${badSvg.length}/${svgs.length} SVG tidak mengikuti konvensi Lucide (viewBox 0 0 24 24, stroke currentColor, width 2)`, badSvg.slice(0, 3))
    : check('CM04', 'lucide', 'pass', `${svgs.length} SVG inline mengikuti konvensi Lucide`));

  // ---- CM05: satu set ikon per proyek (Lucide vs Tabler) ----
  const lucideMark = /lucide|data-lucide/i.test(html + css);
  const tablerMark = /tabler|data-tabler|ti ti-/i.test(html + css);
  checks.push(lucideMark && tablerMark
    ? check('CM05', 'lucide+tabler-icons', 'fail', 'dua set ikon tercampur (Lucide + Tabler) — satu set per proyek; Tabler hanya cadangan bila Lucide tidak punya ikon yang dibutuhkan')
    : check('CM05', 'lucide+tabler-icons', 'pass', lucideMark ? 'set ikon: Lucide' : tablerMark ? 'set ikon: Tabler (cadangan)' : 'tidak ada penanda set ikon (ikon native/generic)'));

  // ---- CM06: font — maks 2 keluarga, wajib OFL-1.1, utamakan variable font ----
  // Fase 15C (merge): var(--token) BUKAN nama keluarga — resolve ke nilai
  // :root-nya dulu (seperti perbaikan validator F01); var yang tidak bisa
  // di-resolve diabaikan, bukan dihitung sebagai keluarga ketiga. Tanpa ini,
  // tokenisasi font F01 membuat hitungan selalu 3 (var + 2 keluarga asli).
  const rootVars = {};
  for (const m of css.matchAll(/:root\s*\{([^}]*)\}/gi)) {
    for (const d of m[1].split(';')) {
      const kv = d.split(':');
      if (kv.length >= 2) rootVars[kv[0].trim()] = kv.slice(1).join(':').trim();
    }
  }
  const resolveFontValue = (value) => {
    const vm = value.match(/var\(\s*(--[\w-]+)\s*\)/);
    if (!vm) return value;
    return rootVars[vm[1]] ?? '';
  };
  const families = new Set();
  for (const m of css.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
    const resolved = resolveFontValue(m[1]);
    if (!resolved) continue;
    for (const f of resolved.split(',')) {
      const name = f.trim().replace(/["']/g, '');
      if (name && !/^(system-ui|sans-serif|serif|monospace|inherit|initial|unset|ui-sans-serif|ui-serif|ui-monospace|-apple-system|BlinkMacSystemFont|Segoe UI|Roboto|Helvetica|Arial)$/i.test(name)) families.add(name);
    }
  }
  const gfLink = (html.match(/fonts\.googleapis\.com\/css2\?family=([^"']+)/i) || [])[1] || '';
  const gfFamilies = gfLink ? gfLink.split('&family=').map((f) => decodeURIComponent(f.split(':')[0].replace(/\+/g, ' '))) : [];
  const allFamilies = new Set([...families, ...gfFamilies]);
  checks.push(allFamilies.size > 2
    ? check('CM06', 'google-fonts', 'fail', `${allFamilies.size} keluarga font dipakai (${[...allFamilies].join(', ')}) — maks 2 (display + body), tiap keluarga wajib OFL-1.1 terverifikasi di METADATA.pb`)
    : check('CM06', 'google-fonts', 'pass', `${allFamilies.size} keluarga font (${[...allFamilies].join(', ') || 'system stack'}) — dalam batas 2`));
  const variableFont = /wght@|variable|font-variation-settings|font-weight:\s*var\(/i.test(html + css);
  checks.push(variableFont
    ? check('CM06b', 'google-fonts', 'pass', 'variable font dipakai (satu file, rentang wght) atau bobot via variabel')
    : check('CM06b', 'google-fonts', 'warn', 'tidak ada tanda variable font — utamakan satu file variable (wght/wdth) daripada banyak file statis'));

  // ---- CM07: accordion / radio-group — state terbaca (radix) ----
  const accordions = [...markup.matchAll(/<(details|button)[^>]*>/gi)].map((m) => m[0]);
  const accTriggers = accordions.filter((t) => /accordion|faq|aria-expanded|data-state/.test(t));
  const badAcc = accTriggers.filter((t) => !/aria-expanded|data-state/.test(t));
  const radios = [...markup.matchAll(/<input[^>]*type=["']radio["'][^>]*>/gi)].map((m) => m[0]);
  const radioNames = new Set(radios.map((r) => (r.match(/name=["']([^"']+)["']/i) || [])[1]).filter(Boolean));
  const checkedRadios = radios.filter((r) => /\bchecked\b/.test(r)).length;
  const radioOk = radios.length === 0 || (radioNames.size > 0 && checkedRadios <= radios.length);
  const accOk = badAcc.length === 0;
  checks.push(!accOk
    ? check('CM07', 'radix-primitives', 'fail', `${badAcc.length} trigger accordion/FAQ tanpa aria-expanded/data-state — state terbuka/tertutup harus terbaca`)
    : !radioOk ? check('CM07', 'radix-primitives', 'fail', 'radio group tanpa name bersama / tanpa pilihan terpilih')
    : check('CM07', 'radix-primitives', 'pass', radios.length ? `accordion state terbaca; radio group ${radioNames.size} grup, ${checkedRadios} terpilih` : 'accordion state terbaca; tidak ada radio group'));

  // ---- CM08: token semantik, bukan hex mentah di komponen (shadcn) ----
  const hexInComponent = (css.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length;
  checks.push(hexInComponent > 0
    ? check('CM08', 'shadcn-ui', 'warn', `${hexInComponent} nilai hex mentah di CSS — komponen shadcn memakai token semantik (primary/secondary/muted/…) bukan hex mentah`)
    : check('CM08', 'shadcn-ui', 'pass', 'tidak ada hex mentah di CSS (token semantik / var)'));

  return writeReport(dir, 'components', 'qa-components (shadcn/radix/daisyui/lucide/tabler/google-fonts)', checks);
}

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/qa-components.mjs <site-dir>'); process.exit(2); }
process.exitCode = await run(dir);
