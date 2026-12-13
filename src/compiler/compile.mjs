/**
 * compile.mjs — Visual Contract v2.7 -> scaffold HTML.
 *
 * Design decisions (see docs/compiler.md):
 * - The CONTRACT is the source of truth for design and gates: palette, type,
 *   hero, section shells + kickers/subs, imagery, motion, signal budget.
 * - COPY that the contract does not specify (H2 headlines, service descriptions,
 *   step bodies, timetable rows, FAQ answers, footer columns) comes from an
 *   optional CONTENT PACK (content.json, produced by `ades brief` from the
 *   brief). The compiler NEVER invents copy: a missing copy slot renders as a
 *   visible TODO placeholder and is listed in the build report.
 * - The output is a SCAFFOLD STARTER, not a finished site: it is structurally
 *   complete and gate-shaped, but it has not passed a stranger test and its
 *   rendered QA still has to run (qa-site / qa-commercial).
 * - Node stdlib only, zero dependencies.
 *
 * Fase 14 (2026-12-12, COMPILER_REBUILD_SPEC §1a): destructive rebuild.
 * No default form: an undeclared scaffold / hero framing / layoutPattern /
 * handoff kind / gallery form fails the build instead of silently rendering
 * the Roda Pagi shape. Dispatch is a registry (LAYOUT_RENDERERS); hero,
 * CSS, WebGL, motion and the form are all driven by contract declarations.
 * L1–L9/M1–M8 hard gates are deleted; their learnings live on as the R-*
 * result checks (QA_MAP §6) at the bottom of this file.
 *
 * Fase 6B (2026-12-11): the compiler learned the Pangkas Senja + Arunika
 * patterns — dedicated renderers for card-grid, process, testimonials,
 * cta-band, reference-grid and the marquee handoff; a semantic theme layer
 * so dark contracts (Arunika) render instead of falling back to a light
 * page; the H1 action colour on the LAST line only; a generic booking form
 * (barber picker, time slots, live summary, WhatsApp handoff) driven by
 * content.booking instead of the Roda Pagi drop-off script.
 *
 * Usage: compileContract(contract, content = {}, options = {})
 *   -> { html, report: { warnings, placeholders, revealUsed, revealDeclared,
 *        signalEmitted, signalMax, wordCounts, sections, resourcesUsed,
 *        resourcesDeclared, resourcesRequired, resourcesRequiredVia,
 *        resourcesAutoVendored, vendorFiles, resourcesMissingVendor } }
 * Fase 6A: options.resourcesDir points at data/resources/. Declared
 * resources are resolved against the registry and rendered as a plain-text
 * "Dibangun Dengan" credit in the footer (no hyperlinks — credits are not
 * loaded dependencies, and a link would trip the repo validator's
 * external-URL gate). A resource that is missing from the registry or whose
 * status is not "verified" is NEVER credited: a visible TODO is emitted
 * instead, and the structural validator fails the contract outright.
 * Fase 7A: options.patternsDir points at data/patterns/. The compiler now
 * also collects what every USED pattern needs (each pattern record's
 * `requiresResources`), what the contract's motion settings imply
 * (library gsap -> gsap + scrolltrigger; lenis.enabled -> lenis), and what
 * its external font dependencies imply (google-fonts) — validates every
 * slug against the registry (unknown/unverified FAILS the build) and
 * auto-vendors the runtime files from the registry records' `artifacts`
 * (local vendor copy, or the declared CDN URL when the contract declares
 * it in external.dependencies). The footer credit stays explicit-only:
 * pattern-derived resources are validated + vendored + reported, not
 * silently credited — the contract author adds them to `resources` when
 * the credit is wanted.
 *
 * Fase 10 (2026-12-12): three sub-levers implemented, each with a named
 * pattern record in data/patterns/ + a registry player behind it.
 * - Section order (HyperUI saas-landing-page/pricing-page templates,
 *   translated to vanilla CSS — no Tailwind classes are imported; the
 *   translation is documented in the contract's majorDecisions): the
 *   contract's sections[] order IS the render order, so the order lives
 *   in the contract, not in code. New layoutPattern 'faq' gets its own
 *   renderer (renderFaq) instead of living inside the gallery.
 * - Proof gallery (PhotoSwipe 5.4.4 lightbox + Flowbite device-mockups,
 *   both translated to vanilla CSS/ESM): renderGallery wraps each figure
 *   in a device frame (laptop for landscape screenshots, phone for
 *   portrait) and a PhotoSwipe trigger; galleryScript() dynamic-imports
 *   the vendored lightbox ESM (kind 'esm' artifacts are vendored but
 *   never emitted as classic <script> tags, like three.module.js).
 * - Fluid type scale (Open Props --font-size-fluid-*, values copied
 *   verbatim from src/props.fonts.css): the cssFor() fallbacks AND the
 *   mobile H1 override now use the fluid tokens, so the scale has one
 *   source of truth (the contract's type.scale, or the Open Props
 *   fallback when the contract does not declare one).
 * - Artifacts of kind 'css' are now vendored like js/esm (copied by
 *   `ades build` into <output>/vendor/ and emitted as <link> tags) —
 *   needed for the PhotoSwipe stylesheet. QA-only tools (playwright,
 *   web-vitals) keep NO artifacts: they are measured at QA time, never
 *   loaded by the page.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeAttr, escapeHtml, sectionId, wordCount } from './util.mjs';
import { contrastRatio, parseHex, relativeLuminance } from './contrast.mjs';
import { siteKindOf, sectionWordCap } from './site-kind.mjs';
import { compileContract as compileContractLegacy } from './compile-legacy.mjs';

// ---------------------------------------------------------------------------
// Fase 15C (merge): the motion policy is the compiler's source of truth for
// canonical motion values (emilkowalski-skills, data/motion-policy.json).
// It is read once at module load; a missing or invalid file FAILS the
// build loudly — a stale/absent policy must never silently ship with
// hardcoded fallbacks. Canon values used below: heroLoadInMs (550),
// heroLoadInEase (power3.out), reveal { y, durationMs, ease, start, once }.
// ---------------------------------------------------------------------------
const MOTION_POLICY = (() => {
  const path = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'motion-policy.json');
  let raw;
  try {
    raw = readFileSync(path, 'utf8');
  } catch {
    throw new Error(`motion-policy.json tidak bisa dibaca (${path}) — compiler menolak build tanpa kebijakan gerak kanonis`);
  }
  const policy = JSON.parse(raw);
  const heroLoadInMs = policy?.gsapTokens?.heroLoadInMs;
  const reveal = policy?.gsapTokens?.reveal ?? {};
  if (!Number.isInteger(heroLoadInMs) || heroLoadInMs <= 0) {
    throw new Error('motion-policy.json: gsapTokens.heroLoadInMs harus integer > 0');
  }
  if (!Number.isInteger(reveal.durationMs) || typeof reveal.ease !== 'string'
    || typeof reveal.start !== 'string' || typeof reveal.y !== 'number' || typeof reveal.once !== 'boolean') {
    throw new Error('motion-policy.json: gsapTokens.reveal tidak lengkap (y/durationMs/ease/start/once)');
  }
  return policy;
})();

const TODO = (label) => `<p class="todo">TODO: ${escapeHtml(label)} — isi dari brief, jangan dikarang.</p>`;

/** Map a hex colour to its palette token name (case-insensitive), or null. */
function tokenNameFor(contract, hex) {
  const t = (contract.palette?.tokens ?? []).find(
    (x) => String(x.hex).toUpperCase() === String(hex ?? '').toUpperCase(),
  );
  return t ? t.name : null;
}

function tokenVar(contract, hex) {
  const name = tokenNameFor(contract, hex);
  return name ? `var(--${name})` : String(hex ?? '');
}

/** "1280x853 landscape, ..." -> { width: 1280, height: 853 }; fallback 1280x853. */
function cropDims(imageryItem) {
  const m = /(\d+)x(\d+)/.exec(String(imageryItem?.crop ?? ''));
  return m ? { width: Number(m[1]), height: Number(m[2]) } : { width: 1280, height: 853 };
}

/** "#RRGGBB" -> "R, G, B" for rgba() construction, or null. */
function rgbTriplet(hex) {
  const p = parseHex(hex);
  return p ? `${p.r}, ${p.g}, ${p.b}` : null;
}

/** Relative luminance of a hex colour, or null. */
function luminance(hex) {
  const p = parseHex(hex);
  return p ? relativeLuminance(p) : null;
}

/**
 * Semantic theme derived from the contract's OWN palette tokens + roles —
 * never from hardcoded token names. (Fase 6B: the old cssFor() hardcoded
 * --paper/--ink/--orange/--steel/--slate/--white, so a dark contract like
 * Arunika — whose tokens are bg/surface/ink/ink-2/amber/wa — rendered a
 * white page with light text. Every rule below now reads a --c-* variable.)
 *
 * - isDark: the token named "ink" is light (luminance > 0.5) — i.e. the
 *   contract's text sits on a dark field (Arunika ink #F3EFE6). Light
 *   contracts have a dark "ink" (Roda #1E2A2E, Senja #26160E).
 * - --c-bg (page background): dark theme -> the brand field (Arunika bg
 *   #141311, the site's real page colour); light theme -> the token named
 *   "paper", else the first background-role token.
 * - --c-dark (dark surfaces: header, hero, steps, footer): the brand token.
 * - --c-surface (alt bands, figcaption grounds): "slate" when present,
 *   else a background-role token that is not the page bg, else the brand.
 * - --c-field (form / input backgrounds): "white" when present, else the
 *   background-role token (Arunika surface #201F1B).
 * - --c-text (body text): the token named "ink", else the brand token.
 * - --c-muted (secondary text): "steel", else "ink-2", else any other
 *   text-role token.
 * - --c-signal: the token whose hex is colorRoles.signalHex.
 * - --c-on-dark (text on dark surfaces): "paper" when present, else the
 *   light "ink" token (dark themes), else the lightest token.
 * - --c-on-signal / --c-on-wa (text on the signal / WA colour): the token
 *   with the highest WCAG contrast against that colour. This picks ink
 *   text on Roda orange (5.66:1), cream text on Senja ember (5.46:1 —
 *   the contract's own role text says so), and amber-ink on Arunika amber.
 * - --c-wa (live/WhatsApp colour): the token named "wa" when present,
 *   else the signal token — the status pill and WA submit use it.
 * - --c-muted-on-dark / --c-signal-on-dark / --c-signal-on-surface: the
 *   muted / signal token lightened toward white until it passes 4.5:1 on
 *   the dark surface (brand / surface). Returned unchanged when it
 *   already passes — Roda / Arunika output is identical for those vars.
 *   (Round 3: Senja steel #6E4B32 and ember #B23E0F are 2.26:1 / 2.98:1
 *   on espresso, so the scaffold's dark-section text failed contrast.)
 */

/**
 * Lighten a hex colour toward white until it reaches minRatio contrast
 * against bgHex (or return it unchanged when it already passes). The
 * token itself is never rewritten, only the derived --c-*-on-dark var.
 */
function lightenTo(hex, bgHex, minRatio = 4.5) {
  const parsed = parseHex(hex);
  if (!parsed) return hex;
  if ((contrastRatio(hex, bgHex) ?? 0) >= minRatio) return hex;
  let { r, g, b } = parsed;
  for (let i = 0; i < 24; i++) {
    r += (255 - r) * 0.25; g += (255 - g) * 0.25; b += (255 - b) * 0.25;
    const cand = '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    if ((contrastRatio(cand, bgHex) ?? 0) >= minRatio) return cand.toUpperCase();
  }
  return '#FFFFFF';
}
function themeFor(contract) {
  const tokens = contract.palette?.tokens ?? [];
  const roles = contract.colorRoles?.roles ?? {};
  const byRole = (role) => tokens.filter((t) => roles[t.name] === role);
  const brand = byRole('brand')[0];
  // Fase 24 (C-05): tidak ada fallback warna brand. Bila kontrak tidak
  // mendeklarasikan token role `brand`, build GAGAL — seluruh tema
  // (bg gelap, --c-dark, theme-color) dulu dibangun di atas ink Roda
  // #1E2A2E bila token brand hilang; warna itu tidak boleh kembali
  // sebagai default diam-diam.
  if (!brand) {
    throw new Error('ades: tidak ada token role "brand" di kontrak (colorRoles.roles) — tema butuh token brand yang dideklarasikan; tanpa itu build gagal (Fase 24 C-05, fail-closed).');
  }
  const bgRole = byRole('background');
  // Fase 14 (C-05): no hardcoded token NAMES anywhere below. The page
  // background is the background-role token (or the brand token when none
  // is declared); isDark comes from that token's luminance, not from a
  // name. A contract with its own token names renders correctly.
  // Fase 14 (v9, R2): page background = token background TERANG
  // (luminance tertinggi), bukan bgRole[0]. Palet ADES punya dua token
  // background (slate gelap + paper terang); bgRole[0] = slate membalik
  // seluruh tema vs build v8 live (bg paper, text ink, field white).
  // Tanpa nama hardcode: terang dipilih dari luminance.
  const bgTok = [...bgRole].sort((a, b) => (luminance(b.hex) ?? 0) - (luminance(a.hex) ?? 0))[0] ?? brand;
  const isDark = (luminance(bgTok.hex) ?? 0) < 0.5;
  const bg = isDark ? brand : bgTok;
  const surface = bgRole.find((t) => t.hex.toUpperCase() !== String(bg.hex).toUpperCase()) ?? brand;
  // field: TIDAK dihitung di sini — butuh text (R3, di bawah, setelah
  // text/muted). R2 awal (lightest-overall) benar untuk tema terang
  // (ADES -> white) tapi merusak tema gelap: token terang keseluruhan
  // adalah text itu sendiri (Arunika cream) -> kartu cream + teks cream.
  const textRole = byRole('text');
  const bestOn = (hex) => {
    let best = null;
    let bestRatio = -1;
    for (const t of tokens) {
      const r = contrastRatio(t.hex, hex);
      if (r !== null && r > bestRatio) { bestRatio = r; best = t; }
    }
    return best ?? textRole[0] ?? brand;
  };
  // Body text: kontras terbaik di atas page background di antara token
  // role text/brand (ADES di atas paper -> ink, seperti v8 live — bukan
  // steel, dan bukan putih). muted: kontras terbaik role text di atas bg
  // di luar text (ADES -> steel, seperti v8 live).
  const textCandidates = tokens.filter((t) => roles[t.name] === 'text' || roles[t.name] === 'brand');
  const textSorted = [...textCandidates].sort((a, b) => (contrastRatio(b.hex, bg.hex) ?? 0) - (contrastRatio(a.hex, bg.hex) ?? 0));
  const text = textSorted[0] ?? bestOn(bg.hex);
  const mutedCandidates = [...textRole].filter((t) => t.name !== text.name)
    .sort((a, b) => (contrastRatio(b.hex, bg.hex) ?? 0) - (contrastRatio(a.hex, bg.hex) ?? 0));
  const muted = mutedCandidates[0]
    ?? [...tokens].filter((t) => t.name !== text.name)
      .sort((a, b) => (contrastRatio(b.hex, bg.hex) ?? 0) - (contrastRatio(a.hex, bg.hex) ?? 0))[0]
    ?? text;
  // R3: field = token dengan kontras TERBAIK terhadap text, di antara token
  // di luar bg dan di luar text. Bukan luminance tertinggi (R2 awal):
  // untuk tema gelap token terang = text itu sendiri -> kartu + teks
  // warnanya sama (Arunika 1:1). ADES -> white, Arunika -> surface gelap.
  const field = [...tokens].filter((t) => t.hex.toUpperCase() !== String(bg.hex).toUpperCase() && t.hex.toUpperCase() !== String(text.hex).toUpperCase())
    .sort((a, b) => (contrastRatio(b.hex, text.hex) ?? 0) - (contrastRatio(a.hex, text.hex) ?? 0))[0] ?? brand;
  const signal = tokens.find((t) => String(t.hex).toUpperCase() === String(contract.colorRoles?.signalHex ?? '').toUpperCase())
    ?? byRole('signal')[0] ?? brand;
  const onDark = bestOn(brand.hex);
  const wa = byRole('signal')[1] ?? signal;
  return {
    isDark,
    bg: bg.hex,
    dark: brand.hex,
    darkRgb: rgbTriplet(brand.hex) ?? '0, 0, 0',
    surface: surface.hex,
    field: field.hex,
    onField: bestOn(field.hex).hex,
    text: text.hex,
    muted: muted.hex,
    signal: signal.hex,
    onDark: onDark.hex,
    mutedOnDark: lightenTo(muted.hex, brand.hex),
    signalOnDark: lightenTo(signal.hex, brand.hex),
    signalOnSurface: lightenTo(signal.hex, surface.hex),
    onSignal: bestOn(signal.hex).hex,
    wa: wa.hex,
    onWa: bestOn(wa.hex).hex,
  };
}

/**
 * Fase 14 (C-04): H1 colour is a per-line DECLARATION, not a law.
 * hero.h1Lines entries are strings (legacy: the tone is derived from
 * hero.highlightedLine) or { text, tone } with tone plain|highlight|
 * action. There is no "last line is always action" rule any more —
 * h1ActionLineIndex() is deleted.
 */
function h1LineText(line) {
  return typeof line === 'string' ? line : String(line?.text ?? '');
}
function h1LineTone(hero, i, line) {
  if (line && typeof line === 'object' && typeof line.tone === 'string') return line.tone;
  return i === (hero?.highlightedLine ?? 0) ? 'highlight' : 'plain';
}
function h1ToneClass(tone) {
  return tone === 'highlight' ? 'line lead' : tone === 'action' ? 'line hl' : 'line';
}

// Fase 12 — page scaffolds: three genuinely different shapes for the
// same contract, so the iteration loop can challenge one shape with
// another instead of nudging numbers on a single scaffold.
//   monument    — the historic shape: giant outline wordmark hero
//                  (Fase 14: the wordmark is hero framing
//                  'monument-wordmark', not a pattern) + marquee handoff,
//                  photo field at the hero's right (42%).
//   proof-first — compact hero (narrower photo, smaller H1, tighter
//                  padding, no marquee band) so the proof strip below
//                  it is the dominant second element; price moves up.
//   narrative   — text-led hero: the photo leaves the side and becomes
//                  a full-width band BELOW the headline (story chapter
//                  order), process section moves up to position 2.
// The scaffold is a rendering choice, not a gate: every scaffold must
// pass the same structural + repo-validator gates, and the compiler
// warns (never silently defaults) on an unknown value.
// Fase 14 (C-01) supersedes that: a missing/unknown scaffold now FAILS
// the build in scaffoldFor() above.
// Fase 14 (C-01): 'monument' is one scaffold among equals — there is no
// default scaffold. A contract that does not declare one (or declares an
// unknown one) FAILS the build instead of silently rendering monument.
export const SCAFFOLDS = ['monument', 'proof-first', 'narrative', 'editorial-ledger'];
export function scaffoldFor(contract) {
  const s = contract?.scaffold;
  if (typeof s !== 'string' || s.length === 0) {
    throw new Error('ades: scaffold tidak dideklarasikan — contract.scaffold wajib diisi (salah satu dari: monument, proof-first, narrative, editorial-ledger). Tanpa deklarasi eksplisit build gagal (Fase 14 C-01).');
  }
  if (!SCAFFOLDS.includes(s)) {
    throw new Error(`ades: scaffold "${s}" tidak dikenal — pilih salah satu dari: ${SCAFFOLDS.join(', ')} (Fase 14 C-01).`);
  }
  return s;
}

// ---------------------------------------------------------------------------
// Layout deal (hutang Fase 23): directionApplied.deal.layout adalah
// SATU-SATUNYA sumber layout turunan referensi. Bila ada, compiler WAJIB
// memakainya (wrap, grid, spacing, band); bila tidak ada (null / deal
// katalog), STRANGLER Fase 24 mendispatch ke renderer legacy
// (compile-legacy.mjs = HEAD verbatim) — tidak ada perubahan output
// untuk situs katalog/Pilot 1.
// Fail-closed: layout yang bentuknya tidak lengkap/valid membuat build
// GAGAL (throw), bukan fallback diam-diam ke perilaku lama. Pemetaan
// komposisi -> section kontrak BERDASARKAN POSISI (composition[i] adalah
// sections[i]); id komposisi ('harga', 'lokasi') TIDAK sama dengan id HTML
// sectionId() ('layanan-harga', 'jam-lokasi') — karena itu pemetaan tidak
// pernah memakai id komposisi. Urutan komposisi yang tidak cocok dengan
// urutan kontrak = build gagal: yang disetujui di gate harus sama dengan
// yang dibangun.
export function layoutDeal(contract) {
  const raw = contract?.directionApplied?.deal?.layout ?? null;
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('ades: directionApplied.deal.layout bukan object — layout deal tidak valid (fail-closed)');
  }
  const fail = (m) => { throw new Error(`ades: layout deal tidak valid — ${m} (fail-closed)`); };
  const { composition, grid, spacing } = raw;
  const sections = composition?.sections;
  if (!Array.isArray(sections) || sections.length === 0) fail('layout.composition.sections kosong — tidak bisa mengikat komposisi ke build');
  const contractSections = contract?.sections ?? [];
  if (sections.length !== contractSections.length) fail(`layout.composition punya ${sections.length} section tapi kontrak punya ${contractSections.length} — layout deal diturunkan untuk section yang berbeda`);
  sections.forEach((s, i) => {
    if (s?.order !== i + 1) fail(`layout.composition[${i}].order harus ${i + 1} (urutan komposisi = urutan kontrak)`);
    if (typeof s?.id !== 'string' || s.id.length === 0) fail(`layout.composition[${i}].id hilang`);
    if (s?.band !== 'light' && s?.band !== 'dark') fail(`layout.composition[${i}].band harus 'light'|'dark'`);
  });
  const int8 = (v, name) => {
    if (!Number.isInteger(v) || v <= 0 || v % 8 !== 0) fail(`${name} harus bilangan bulat kelipatan 8 > 0 (dapat ${JSON.stringify(v)})`);
    return v;
  };
  if (!Number.isInteger(grid?.contentMaxWidthPx) || grid.contentMaxWidthPx <= 0) fail('layout.grid.contentMaxWidthPx harus bilangan bulat > 0');
  if (!Number.isInteger(grid?.columns) || grid.columns < 2 || grid.columns > 12) fail('layout.grid.columns harus bilangan bulat 2..12');
  int8(grid?.gutterPx, 'layout.grid.gutterPx');
  int8(spacing?.sectionPaddingPx, 'layout.spacing.sectionPaddingPx');
  const scalePx = spacing?.scalePx;
  if (!Array.isArray(scalePx) || scalePx.length === 0 || scalePx.some((v) => !Number.isInteger(v) || v <= 0 || v % 8 !== 0)) fail('layout.spacing.scalePx harus array bilangan bulat kelipatan 8 > 0');
  if (scalePx.some((v, i) => i > 0 && v <= scalePx[i - 1])) fail('layout.spacing.scalePx harus menaik (tangga spacing)');
  if (scalePx[scalePx.length - 1] !== spacing.sectionPaddingPx) fail('layout.spacing.scalePx elemen terakhir harus = sectionPaddingPx (puncak tangga = padding section)');
  // LY-S3 (turunkan-ulang spacing, 13 Des 2026): gap per section dari
  // tangga section-level korpus — SATU nilai per section non-footer,
  // urutan = urutan kontrak (posisi, seperti komposisi). Puncak tangga
  // (nilai terbesar) harus = sectionPaddingPx; nilai di bawah puncak
  // adalah anak tangga yang lebih kecil, bukan pelanggaran.
  const gaps = spacing?.sectionGapsPx;
  const nonFooterCount = contractSections.filter((s) => !isFooterSection(s)).length;
  if (!Array.isArray(gaps) || gaps.length !== nonFooterCount) fail(`layout.spacing.sectionGapsPx harus array ${nonFooterCount} nilai (satu per section non-footer, urutan = urutan kontrak)`);
  gaps.forEach((g) => int8(g, 'layout.spacing.sectionGapsPx'));
  if (Math.max(...gaps) !== spacing.sectionPaddingPx) fail('layout.spacing.sectionGapsPx nilai terbesar harus = sectionPaddingPx (puncak tangga = gap terbesar)');
  return { composition, grid, spacing };
}

// Fase 28 (Pekerja C) — binding slot deal anatomi/motion/density ke
// compiler. Slot hidup di `contract.directionApplied.deal` (satu rumah
// dengan `layout`, ditulis apply-direction.mjs dari `direction.deal`)
// dan dibaca DI SINI sebagai satu enforcement point, cermin layoutDeal().
// Tanpa slot (deal v1/katalog) -> null: jalur legacy tidak berubah,
// jalur deal tidak meng-emit CSS slot apa pun (byte-identik).
// Slot yang hadir tapi cacat -> THROW (fail-closed), bukan fallback
// diam-diam. Validasi ini adalah MIRROR dari aturan derivasi Fase 27
// (scripts/reference-deal.mjs deriveDealSlots): nilai yang boleh lolos
// HANYA yang bisa diturunkan pool — enum di luar daftar, radius bukan
// bilangan, 9999 di luar tombol, kunci tak dikenal, atau slot
// setengah-setengah semuanya gagal.
export const DEAL_SLOT_SHADOWS = ['one-tier'];
export const DEAL_SLOT_DIVIDERS = ['hairline'];
export const DEAL_SLOT_HOVERS = ['color-only'];
export const DEAL_SLOT_SCROLL_PACINGS = ['bands'];
export const DEAL_SLOT_MARQUEES = ['none', 'trust-only'];
export const DEAL_SLOT_ACCENTS = ['one-accent-scarce'];
export const DEAL_SLOT_RHYTHMS = ['tight-inside-generous-between'];

/**
 * Validasi + normalisasi slot deal ({ anatomy, motion, density }).
 * @returns {{ anatomy?, motion?, density? } | null} — null bila deal
 *   tidak membawa slot sama sekali (deal v1). Hanya slot yang hadir
 *   yang dikembalikan; slot yang tidak hadir tidak dirender.
 * @throws bila slot hadir tapi tidak valid (fail-closed).
 */
export function validateDealSlots(deal) {
  if (deal === null || deal === undefined) return null;
  if (typeof deal !== 'object' || Array.isArray(deal)) {
    throw new Error('ades: deal slot tidak valid — deal bukan object (fail-closed)');
  }
  const { anatomy, motion, density } = deal;
  if (anatomy === undefined && motion === undefined && density === undefined) return null;
  const fail = (m) => { throw new Error(`ades: deal slot tidak valid — ${m} (fail-closed)`); };
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const noUnknown = (obj, known, where) => {
    for (const k of Object.keys(obj)) {
      if (!known.includes(k)) fail(`${where}: kunci tak dikenal "${k}" (dikenal: ${known.join(', ')})`);
    }
  };
  const radiusPx = (v, where, { pill = false } = {}) => {
    if (!Number.isInteger(v)) fail(`${where} harus bilangan bulat (dapat ${JSON.stringify(v)})`);
    if (pill && v === 9999) return v;
    if (v < 0 || v > 64) fail(`${where} harus 0..64${pill ? ' atau 9999 (pill)' : ''} (dapat ${v})`);
    return v;
  };
  const out = {};
  if (anatomy !== undefined) {
    if (!isObj(anatomy)) fail('deal.anatomy bukan object');
    noUnknown(anatomy, ['button', 'card', 'input', 'shadow', 'divider', 'source'], 'deal.anatomy');
    for (const k of ['button', 'card', 'input', 'shadow', 'divider']) {
      if (anatomy[k] === undefined) fail(`deal.anatomy.${k} hilang — slot anatomi harus lengkap (button/card/input/shadow/divider)`);
    }
    if (!isObj(anatomy.button)) fail('deal.anatomy.button bukan object');
    noUnknown(anatomy.button, ['radiusPx', 'radius', 'padding'], 'deal.anatomy.button');
    const btnR = radiusPx(anatomy.button.radiusPx, 'deal.anatomy.button.radiusPx', { pill: true });
    const expectRadius = btnR === 9999 ? 'pill' : `${btnR}px`;
    if (anatomy.button.radius !== expectRadius) {
      fail(`deal.anatomy.button.radius harus "${expectRadius}" untuk radiusPx ${btnR} (dapat ${JSON.stringify(anatomy.button.radius)})`);
    }
    const pad = anatomy.button.padding;
    const padM = typeof pad === 'string' ? /^(\d+)px (\d+)px$/.exec(pad) : null;
    if (!padM || Number(padM[1]) > 64 || Number(padM[2]) > 64) {
      fail(`deal.anatomy.button.padding harus "<n>px <m>px" dengan tiap nilai 0..64 (dapat ${JSON.stringify(pad)})`);
    }
    if (!isObj(anatomy.card)) fail('deal.anatomy.card bukan object');
    noUnknown(anatomy.card, ['radiusPx'], 'deal.anatomy.card');
    // 9999 (pill) hanya untuk tombol — kartu/input pill bukan nilai
    // derivasi (pool hanya r0/r8/r12/r16) dan gagal di sini.
    radiusPx(anatomy.card.radiusPx, 'deal.anatomy.card.radiusPx');
    if (!isObj(anatomy.input)) fail('deal.anatomy.input bukan object');
    noUnknown(anatomy.input, ['radiusPx'], 'deal.anatomy.input');
    radiusPx(anatomy.input.radiusPx, 'deal.anatomy.input.radiusPx');
    if (!DEAL_SLOT_SHADOWS.includes(anatomy.shadow)) fail(`deal.anatomy.shadow harus ${DEAL_SLOT_SHADOWS.join('|')} (dapat ${JSON.stringify(anatomy.shadow)})`);
    if (!DEAL_SLOT_DIVIDERS.includes(anatomy.divider)) fail(`deal.anatomy.divider harus ${DEAL_SLOT_DIVIDERS.join('|')} (dapat ${JSON.stringify(anatomy.divider)})`);
    if (anatomy.source !== undefined && typeof anatomy.source !== 'string') fail('deal.anatomy.source harus string');
    out.anatomy = JSON.parse(JSON.stringify(anatomy));
  }
  if (motion !== undefined) {
    if (!isObj(motion)) fail('deal.motion bukan object');
    noUnknown(motion, ['hover', 'scrollPacing', 'marquee', 'durationMs', 'source'], 'deal.motion');
    for (const k of ['hover', 'scrollPacing', 'marquee', 'durationMs']) {
      if (motion[k] === undefined) fail(`deal.motion.${k} hilang — slot motion harus lengkap (hover/scrollPacing/marquee/durationMs, null bila gap)`);
    }
    if (!DEAL_SLOT_HOVERS.includes(motion.hover)) fail(`deal.motion.hover harus ${DEAL_SLOT_HOVERS.join('|')} (dapat ${JSON.stringify(motion.hover)})`);
    if (!DEAL_SLOT_SCROLL_PACINGS.includes(motion.scrollPacing)) fail(`deal.motion.scrollPacing harus ${DEAL_SLOT_SCROLL_PACINGS.join('|')} (dapat ${JSON.stringify(motion.scrollPacing)})`);
    if (!DEAL_SLOT_MARQUEES.includes(motion.marquee)) fail(`deal.motion.marquee harus ${DEAL_SLOT_MARQUEES.join('|')} (dapat ${JSON.stringify(motion.marquee)})`);
    if (motion.durationMs !== null && (!Number.isInteger(motion.durationMs) || motion.durationMs < 0 || motion.durationMs > 2000)) {
      fail(`deal.motion.durationMs harus null (gap) atau bilangan bulat 0..2000 (dapat ${JSON.stringify(motion.durationMs)})`);
    }
    if (motion.source !== undefined && typeof motion.source !== 'string') fail('deal.motion.source harus string');
    out.motion = JSON.parse(JSON.stringify(motion));
  }
  if (density !== undefined) {
    if (!isObj(density)) fail('deal.density bukan object');
    noUnknown(density, ['accent', 'rhythm', 'cardGapPx', 'signalBudget', 'source'], 'deal.density');
    for (const k of ['accent', 'rhythm', 'cardGapPx', 'signalBudget']) {
      if (density[k] === undefined) fail(`deal.density.${k} hilang — slot densitas harus lengkap (accent/rhythm/cardGapPx/signalBudget, null bila gap)`);
    }
    if (!DEAL_SLOT_ACCENTS.includes(density.accent)) fail(`deal.density.accent harus ${DEAL_SLOT_ACCENTS.join('|')} (dapat ${JSON.stringify(density.accent)})`);
    if (!DEAL_SLOT_RHYTHMS.includes(density.rhythm)) fail(`deal.density.rhythm harus ${DEAL_SLOT_RHYTHMS.join('|')} (dapat ${JSON.stringify(density.rhythm)})`);
    const gapM = typeof density.cardGapPx === 'string' ? /^(\d+)-(\d+)$/.exec(density.cardGapPx) : null;
    if (!gapM || Number(gapM[1]) >= Number(gapM[2]) || Number(gapM[1]) > 64 || Number(gapM[2]) > 64) {
      fail(`deal.density.cardGapPx harus rentang "<lo>-<hi>" dengan 0 <= lo < hi <= 64 (dapat ${JSON.stringify(density.cardGapPx)})`);
    }
    if (density.signalBudget !== null && (!Number.isInteger(density.signalBudget) || density.signalBudget <= 0)) {
      fail(`deal.density.signalBudget harus null (gap) atau bilangan bulat > 0 (dapat ${JSON.stringify(density.signalBudget)})`);
    }
    if (density.source !== undefined && typeof density.source !== 'string') fail('deal.density.source harus string');
    out.density = JSON.parse(JSON.stringify(density));
  }
  return out;
}

/** Slot deal kontrak (dari directionApplied.deal) — null bila tidak ada. */
export function dealSlots(contract) {
  return validateDealSlots(contract?.directionApplied?.deal ?? null);
}

// Section kontrak yang dirender sebagai <section> (footer dirender sebagai
// <footer>, bukan <section> — tidak ada aturan section untuknya).
function isFooterSection(s) {
  return s?.layoutPattern === 'single-column' && /footer/i.test(s?.name ?? '');
}

// id HTML + band per section kontrak, dari komposisi layout (posisi).
// Hanya section yang dirender sebagai <section>.
function layoutSections(contract, layout) {
  return (contract.sections ?? [])
    .map((s, i) => ({
      section: s,
      id: sectionId(s),
      band: layout.composition.sections[i]?.band ?? null,
    }))
    .filter((x) => x.band !== null && !isFooterSection(x.section));
}

// Band deal untuk satu section kontrak (posisi = urutan kontrak).
function bandOfSection(contract, layout, section) {
  const i = (contract.sections ?? []).indexOf(section);
  return i < 0 ? null : layout.composition.sections[i]?.band ?? null;
}

// Gap deal (LY-S3) untuk satu section kontrak — posisi di antara section
// non-footer, seperti layoutSpacingCss. Dipakai geometri hero (C-09:
// padding hero = gap section hero dari deal, bukan angka compiler).
function gapForSection(contract, layout, section) {
  const entries = layoutSections(contract, layout);
  const i = entries.findIndex((x) => x.section === section);
  return i < 0 ? layout.spacing.sectionPaddingPx : layout.spacing.sectionGapsPx[i];
}

// ---------------------------------------------------------------- CSS ---

// Fase 24 (C-03): gapCss legacy DIHAPUS. Dulu gapPx kontrak (dari ritme
// scaffold lama, bukan dari deal) menimpa section yang mendeklarasikannya,
// sementara section tanpa gapPx jatuh ke ritme dasar 72/88px — di bawah
// lantai R59 (120px). Ritme section sekarang HANYA dari
// layoutSpacingCss() di bawah (sectionGapsPx deal, tangga LY-S3);
// tanpa deal tidak ada ritme sama sekali karena layoutDeal() throw
// (C-14) — bukan 72/88px.

// Binding layout deal (hutang Fase 23): spacing deal menggantikan gapCss.
// Gap per section = sectionGapsPx deal (tangga LY-S3: 120/128/160px,
// bervariasi, semua >= 120px) — SATU nilai per section non-footer,
// urutan = urutan kontrak. gapPx kontrak berasal dari ritme scaffold
// lama, bukan dari deal yang disetujui di gate — karena itu gapPx yang
// digantikan dicatat sebagai komentar di CSS (audit) + warning build di
// compileContract. Footer (gapPx 0) tidak punya aturan section.
// Hero tidak punya id di HTML (kecuali framing demo-led) — aturannya
// memakai kelas .hero supaya gap hero selalu mengenai section hero;
// R59-render mengukur paddingTop hasil render semua section, termasuk
// hero, jadi hero WAJIB punya aturan gap (bukan aturan dasar 88px).
// Binding ini TIDAK melonggarkan R59 — R59 tetap yang menilai; bila deal
// dan gate bertabrakan, judge yang bicara.
function layoutSpacingCss(contract, layout) {
  const gaps = layout.spacing.sectionGapsPx;
  const sections = layoutSections(contract, layout);
  const rules = sections.map((x, i) => {
    const sel = x.id === 'hero' ? 'section.hero' : `section#${x.id}`;
    return `${sel}{padding:${gaps[i]}px 0}`;
  });
  if (rules.length === 0) return '';
  let j = 0;
  const superseded = [];
  for (const s of (contract.sections ?? [])) {
    if (isFooterSection(s)) continue;
    const gap = gaps[j++];
    if (Number.isInteger(s?.gapPx) && s.gapPx > 0 && s.gapPx !== gap) superseded.push(`${sectionId(s)}:${s.gapPx}->${gap}`);
  }
  return `\n/* Layout deal: gap section ${gaps.join('/')}px dari deal.layout.spacing.sectionGapsPx (referensi, LY-S3), BUKAN gapPx kontrak${superseded.length > 0 ? ` — gapPx digantikan: ${superseded.join(', ')}` : ''} */\n@media (min-width:641px){\n${rules.join('\n')}\n}\n`;
}

// Binding layout deal (hutang Fase 23 — ditegakkan Fase 24): wrap +
// grid + tangga spacing + band eksplisit. Di-emit SETELAH cssScaffold
// agar menang atas nilai scaffold pada spesifisitas yang sama. Layout
// selalu ada di sini (layoutDeal throw bila tidak ada, C-14).
// Grid (Fase 24 C-15): SEMUA grid diikat ke deal.layout.grid — .cards,
// .showcase-grid, .refs, .case-studies .cases — dengan konvensi yang
// sama (anak grid span 2 kolom, seperti .cards). Pemetaan per-grid
// (tiap grid mungkin butuh kolom berbeda) BELUM ADA di deal — itu celah
// yang dicatat, bukan dikarang: satu grid deal dipakai semua grid.
// Band: aturan latar + turunan meniru daftar blok nth-of-type scaffold
// editorial-ledger yang sudah dihapus (ledger, big-statement, pstep,
// showcase, case, card, figures) + faq. Blok nth-of-type scaffold
// DIHAPUS Fase 24 (C-02): hanya ada SATU implementasi band, dari deal.
// Terang/gelap komponen (Fase 24 C-07/C-12): `.steps`, `.hours` dan
// `.cta-band` tidak lagi membawa latar gelap sendiri — warna turunannya
// (step-num, steps-rule, baris timetable, divider hours, tagline
// cta-band, closed-day) punya nilai default sisi TERANG dan override
// sisi GELAP di blok band ini, jadi terang/gelap HANYA dari komposisi
// deal. Workaround `hoursLight` DIHAPUS sebagai konsekuensinya.
// Mobile: deal tidak menetapkan padding section mobile (LY-S3 hanya
// bukti desktop) — compiler TIDAK meng-emit padding section mobile
// (kekosongan bukti, Fase 24 C-04); sumbu itu harus diturunkan deal.
function layoutCss(contract, layout) {
  if (!layout) throw new Error('ades: layoutCss dipanggil tanpa layout deal — layout wajib ada (Fase 24 C-14, fail-closed).');
  const { grid, spacing } = layout;
  const darkIds = layoutSections(contract, layout)
    .filter((x) => x.band === 'dark').map((x) => x.id);
  const isSel = darkIds.map((id) => `#${id}`).join(',');
  const scaleVars = spacing.scalePx.map((v, i) => `  --layout-sp-${i + 1}:${v}px;`).join('\n');
  const bands = darkIds.length === 0 ? '' : `
/* Layout deal: band gelap eksplisit dari komposisi (bukan nth-of-type scaffold) */
main section:is(${isSel}){background:var(--c-dark);color:var(--c-on-dark)}
main section:is(${isSel}) h2,main section:is(${isSel}) h3{color:var(--c-on-dark)}
main section:is(${isSel}) .section-head p{color:var(--c-muted-on-dark)}
main section:is(${isSel}) .ledger-name,main section:is(${isSel}) .ledger-price{color:var(--c-on-dark)}
main section:is(${isSel}) .ledger-desc{color:var(--c-muted-on-dark)}
main section:is(${isSel}) .ledger-dots,main section:is(${isSel}) .ledger-row,main section:is(${isSel}) .ledger-item{border-bottom-color:var(--c-muted-on-dark)}
main section:is(${isSel}) .big-statement{color:var(--c-on-dark)}
main section:is(${isSel}) .example-note,main section:is(${isSel}) .pstep-num,main section:is(${isSel}) .pstep p,main section:is(${isSel}) .hscroll-gallery figcaption{color:var(--c-muted-on-dark)}
main section:is(${isSel}) .pstep-num{color:var(--c-on-dark)}
main section:is(${isSel}) .showcase-card h3,main section:is(${isSel}) .showcase-card .showcase-fact,main section:is(${isSel}) .case h3,main section:is(${isSel}) .case .case-result,main section:is(${isSel}) .case .case-quote,main section:is(${isSel}) .case p:not(.case-kind):not(.case-timeline){color:var(--c-text)}
main section:is(${isSel}) .card h3,main section:is(${isSel}) .card p{color:var(--c-text)}
main section:is(${isSel}) .figures figcaption{color:var(--c-muted-on-dark)}
main section:is(${isSel}) .faq details p,main section:is(${isSel}) .faq .lede{color:var(--c-muted-on-dark)}
main section:is(${isSel}) .faq{border-top-color:var(--c-muted-on-dark)}
main section:is(${isSel}) .faq details{border-bottom-color:var(--c-muted-on-dark)}
main section:is(${isSel}) .step-num,main section:is(${isSel}) .step p{color:var(--c-on-dark)}
main section:is(${isSel}) .steps-rule{background:var(--c-on-dark)}
main section:is(${isSel}) .timetable .row{border-bottom-color:var(--paper-25)}
main section:is(${isSel}) .timetable .closed .day{color:var(--c-signal-on-surface)}
main section:is(${isSel}) .timetable .closed .time{color:var(--c-on-dark)}
main section:is(${isSel}) .hours hr.divider{border-top-color:var(--paper-25)}
main section:is(${isSel}) .cta-band .tagline{color:var(--c-on-dark)}
`;
  // Fase 30 (judge Lensa Timur ronde 1): tiga celah binding layout deal.
  // (1) Hero editorial-asymmetric band light: scaffold editorial-ledger
  // memaksa .hero gelap tanpa syarat, jadi komposisi deal hero-light
  // tidak pernah terwujud (H1 signal di atas ground gelap 2,7:1) dan
  // padding section deal (120px) mendorong hero 33px melewati fold
  // 1440x900 (T01). Framing editorial adalah bentuk fold-locked:
  // min-height 100svh + konten terpusat, padding clearance header —
  // gap deal berlaku untuk section konten, bukan geometri hero
  // (preseden full-bleed-photo 100svh). Mobile tidak disentuh (hero
  // 390x844 sudah tepat 844).
  const heroBand = layoutSections(contract, layout).find((x) => x.id === 'hero')?.band;
  const editorialHeroCss = contract.hero?.framing === 'editorial-asymmetric' && heroBand === 'light' ? `
/* Layout deal: hero editorial band light (komposisi deal) + fold-locked */
section.hero.hero-framing-editorial-asymmetric{background:var(--c-bg);color:var(--c-text)}
section.hero.hero-framing-editorial-asymmetric .hero-sub,section.hero.hero-framing-editorial-asymmetric .hero-facts,section.hero.hero-framing-editorial-asymmetric .hero-facts b,section.hero.hero-framing-editorial-asymmetric .hero-facts strong{color:var(--c-text)}
section.hero.hero-framing-editorial-asymmetric .hero-evidence{color:var(--c-muted)}
section.hero.hero-framing-editorial-asymmetric .ghost{border-color:var(--c-text);color:var(--c-text)}
@media (min-width:641px){
section.hero.hero-framing-editorial-asymmetric{min-height:100svh;padding-top:72px;padding-bottom:32px;display:flex;align-items:center}
section.hero.hero-framing-editorial-asymmetric .hero-editorial{width:100%}
}
` : '';
  // (2) Ritme compact (sectionPaddingPx <= 128, tanpa tangga 160):
  // katalog price-board dan galeri figures dirender padat multi-kolom
  // di desktop — satu kolom price-board 10 produk = 1686px dan figures
  // 2 kolom 8 foto = 1686px, keduanya melewati batas section 1320px
  // (T02). Deal ritme penuh (160) tidak berubah.
  const compactCss = spacing.sectionPaddingPx <= 128 ? `
/* Layout deal ritme compact: katalog + galeri padat multi-kolom (desktop) */
@media (min-width:1025px){
.services .svc-groups{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px;align-items:start}
.services .svc-groups hr.divider{display:none}
.services .svc-groups .svc-price{font-size:clamp(20px,1.8vw,26px)}
.figures{grid-template-columns:repeat(4,minmax(0,1fr))}
.figures figure img{height:200px}
}
` : '';
  // (3) Baris price-board di band gelap: .svc-desc memakai --c-muted
  // (2,9:1 di atas ground gelap) — turunan on-dark yang sama seperti
  // ledger-desc. Hanya di-emit bila kontrak punya section price-board.
  const hasPriceBoard = (contract.sections ?? []).some((s) => s.layoutPattern === 'price-board');
  const svcDarkCss = hasPriceBoard && darkIds.length > 0 ? `
main section:is(${isSel}) .svc-name,main section:is(${isSel}) .svc-price{color:var(--c-on-dark)}
main section:is(${isSel}) .svc-desc{color:var(--c-muted-on-dark)}
main section:is(${isSel}) .svc{border-bottom-color:var(--c-muted-on-dark)}
` : '';
  return `
/* Layout deal (referensi): grid ${grid.columns} kolom / gutter ${grid.gutterPx}px / konten ${grid.contentMaxWidthPx}px; spacing ${spacing.scalePx.join('/')}px */
:root{
  --layout-max:${grid.contentMaxWidthPx}px;
  --layout-cols:${grid.columns};
  --layout-gutter:${grid.gutterPx}px;
${scaleVars}
}
.wrap{max-width:${grid.contentMaxWidthPx}px}
.cards{grid-template-columns:repeat(${grid.columns},minmax(0,1fr));gap:${grid.gutterPx}px}
.cards>*{grid-column:span 2}
.showcase-grid{grid-template-columns:repeat(${grid.columns},minmax(0,1fr));gap:${grid.gutterPx}px}
.showcase-grid>*{grid-column:span 2}
.refs{grid-template-columns:repeat(${grid.columns},minmax(0,1fr));gap:${grid.gutterPx}px}
.refs>*{grid-column:span 2}
.case-studies .cases{grid-template-columns:repeat(${grid.columns},minmax(0,1fr));gap:${grid.gutterPx}px}
.case-studies .cases>*{grid-column:span 2}
@media (max-width:640px){.cards{grid-template-columns:1fr}.cards>*{grid-column:auto}.showcase-grid{grid-template-columns:1fr}.showcase-grid>*{grid-column:auto}.refs{grid-template-columns:1fr}.refs>*{grid-column:auto}.case-studies .cases{grid-template-columns:1fr}.case-studies .cases>*{grid-column:auto}}
${bands}${editorialHeroCss}${compactCss}${svcDarkCss}`;
}

// Fase 16 (M12): semua :hover di-gate ke perangkat ber-pointer halus —
// hover di layar sentuh tidak ada artinya dan memicu state lengket.
function hoverGateCss() {
  return `\n/* Fase 16 (M12): hover hanya di perangkat hover-capable */\n@media (hover: hover) and (pointer: fine){\nnav.main a:hover{opacity:.75;text-decoration:underline}\n.btn:hover{transform:translateY(-2px)}\n.cta:hover{transform:translateY(-2px)}\n.ghost:hover{transform:translateY(-2px)}\n.svc:hover{transform:translateX(4px)}\n.figures figure:hover img{transform:scale(1.02)}\n.faq summary:hover{opacity:.75}\n.hero-demo-load:hover{transform:translateX(-50%) translateY(-2px)}\nbutton.submit:hover{transform:translateY(-2px)}\n}\n`;
}

// Fase 28 (Pekerja C) — CSS slot deal (anatomi/motion/densitas).
// Di-emit SETELAH layoutCss + hoverGateCss agar menang atas nilai
// scaffold pada spesifisitas yang sama. Tanpa slot -> '' (tidak ada
// byte yang berubah di jalur legacy/deal-v1). Slot HANYA me-render
// nilai yang sudah dipilih derivasi (validateDealSlots sudah
// memvalidasi) — compiler tidak memilih lagi.
//
// Nilai dirender lewat var --slot-* di :root + var() di aturan, bukan
// literal: (1) nilai deal verbatim (padding 12px 24px, gap 12px) tidak
// boleh ditulis ulang grid sweep U1/X21 (roundSpacingToGrid melewati
// nilai var() + custom property); (2) satu tempat untuk melihat nilai
// slot di CSS hasil build.
//
// Peta slot -> CSS (lihat docs/qa/deal-slots-binding.md):
// - button radius+padding -> .btn/.cta/.ghost/button.submit.
//   Padding mobile .hero-cta .cta (8px 18px, spesifisitas lebih tinggi)
//   tetap berlaku — slot mengatur default, bukan compact mobile.
// - card radius -> .card/.ref-card/.showcase-card. Foto di dalam kartu
//   (.card .card-photo, 12px) TIDAK diubah — slot hanya menyebut radius
//   kartu, bukan radius imagery.
// - input radius -> .field select/.field input (compiler tidak punya
//   aturan textarea — tidak ada yang diubah di sana).
// - shadow one-tier -> SATU tier bayangan, hanya untuk imagery produk
//   (.card .card-photo memakai --slot-shadow, nilai yang sama dengan
//   satu-satunya elevation shadow compiler yang sudah ada,
//   .mockup-phone 0 12px 32px — pool menyatakan JUMLAH tier (satu),
//   bukan angka px, jadi tidak ada px yang dikarang dari klaim brand);
//   kartu/chrome tidak membawa elevation (.card/.ref-card/
//   .showcase-card/.eye-toggle box-shadow:none). Ring seleksi/fokus
//   (.card.featured, :focus-visible, .opt-card checked) BUKAN tier
//   elevasi — mereka outline, dan bertahan karena spesifisitasnya lebih
//   tinggi dari aturan .card di sini.
// - divider hairline -> semua pembatas baris jadi 1px
//   (border-bottom-width / border-top-width hr.divider); warna dan
//   gaya garis tidak diubah.
// - hover color-only -> SEMUA hover berbasis transform dihapus
//   (.btn/.cta/.ghost/button.submit lift, .svc geser, figure scale;
//   .hero-demo-load keeps translateX(-50%) centering, hanya lift-nya
//   yang hilang) dan transisi tombol DIMATIKAN (transition:none):
//   perubahan warna hover terjadi seketika. Transisi properti warna
//   (background-color/color/border-color/filter) melanggar M05
//   (motion canon: hanya transform/opacity yang boleh dianimasikan) —
//   terbukti di judge Lensa Timur ronde 1 (Fase 30): slot Fase 28
//   belum pernah melewati judge sebelum itu. Pool tidak menyebut
//   warna hover spesifik — umpan balik warnanya adalah
//   filter:brightness(.92), pergeseran warna generik tanpa token baru
//   (pilihan rendering compiler, BUKAN derivasi pool — dicatat jujur).
// - density cardGapPx '8-16' (rentang, bukan satu px) -> 12px, titik
//   tengah rentang (deterministik, dicatat) pada grid kartu (.cards).
//   Grid lain (.showcase-grid/.refs/.cases) tetap memakai gutter layout
//   deal: card-gap densitas (khusus kartu) menang atas gutter layout
//   (umum) HANYA di .cards — preseden eksplisit, bukan diam-diam.
// - motion scrollPacing 'bands', density rhythm
//   'tight-inside-generous-between', density accent 'one-accent-scarce'
//   TIDAK meng-emit CSS baru: maknanya SUDAH dirender binding lain —
//   band selang-seling layout (LY-C1) + spacing LY-S3 untuk pacing/
//   ritme, anggaran signal C-11 untuk accent-discipline. durationMs
//   null / signalBudget null adalah gap yang dideklarasikan — tidak ada
//   yang di-emit. Marquee 'none' = tidak ada CSS marquee dari slot
//   (marquee hanya muncul bila kontrak mendeklarasikan handoff marquee
//   — kontradiksi itu BELUM di-fail-closed, lihat doc).
function dealSlotsCss(contract, slots) {
  if (!slots) return '';
  const a = slots.anatomy ?? null;
  const m = slots.motion ?? null;
  const d = slots.density ?? null;
  if (!a && !m && !d) return '';
  const vars = [];
  const rules = [];
  if (a) {
    const btnRadius = a.button.radiusPx === 9999 ? '9999px' : `${a.button.radiusPx}px`;
    vars.push(`  --slot-btn-radius:${btnRadius};`);
    vars.push(`  --slot-btn-padding:${a.button.padding};`);
    vars.push(`  --slot-card-radius:${a.card.radiusPx}px;`);
    vars.push(`  --slot-input-radius:${a.input.radiusPx}px;`);
    // Satu tier shadow (lihat komentar di atas — nilai = elevation
    // shadow tunggal compiler yang sudah ada, bukan karangan pool).
    vars.push('  --slot-shadow:0 12px 32px var(--ink-28);');
    rules.push('.btn,.cta,.ghost,button.submit{border-radius:var(--slot-btn-radius);padding:var(--slot-btn-padding)}');
    rules.push('.card,.ref-card,.showcase-card{border-radius:var(--slot-card-radius);box-shadow:none}');
    rules.push('.card .card-photo{box-shadow:var(--slot-shadow)}');
    rules.push('.eye-toggle{box-shadow:none}');
    rules.push('.field select,.field input{border-radius:var(--slot-input-radius)}');
    rules.push('.svc,.step,.process-list .pstep,.process-steps .pstep,.faq details,.timetable .row,.ledger-row,.ledger-item,.summary .sum-row{border-bottom-width:1px}');
    rules.push('hr.divider,.services hr.divider,.hours hr.divider{border-top-width:1px}');
  }
  if (m && m.hover === 'color-only') {
    rules.push('.btn,.cta,.ghost,button.submit{transition:none}');
    rules.push('@media (hover: hover) and (pointer: fine){.btn:hover,.cta:hover,.ghost:hover,button.submit:hover{transform:none;filter:brightness(.92)}.svc:hover{transform:none}.figures figure:hover img{transform:none}.hero-demo-load:hover{transform:translateX(-50%)}}');
  }
  if (d) {
    const gapM = /^(\d+)-(\d+)$/.exec(d.cardGapPx);
    const cardGap = Math.floor((Number(gapM[1]) + Number(gapM[2])) / 2);
    vars.push(`  --slot-card-gap:${cardGap}px;`);
    rules.push('.cards{gap:var(--slot-card-gap)}');
  }
  return `\n/* Deal slots Fase 28 (anatomy/motion/density, dari directionApplied.deal — nilai dipilih derivasi, compiler hanya me-render) */\n:root{\n${vars.join('\n')}\n}\n${rules.join('\n')}\n`;
}

// Fase 16 (U1/X21): grid sweep — semua nilai spacing (padding, margin,
// gap, top/left/right/bottom) dibulatkan ke kelipatan 8 terdekat (seri ke
// atas), agar 4px-grid + skala 4/8/16/32/48/64 + aturan 4pt UX terpenuhi
// dari compiler, bukan dari ingatan. Dilewati: nilai di dalam
// calc()/clamp()/var()/max()/min()/env(), properti non-spacing
// (font-size, border-radius, width/height, letter-spacing), dan
// scroll-margin-top / scroll-padding-top (nama properti dibatasi penuh).
const SPACING_PROPS = new Set(['padding', 'padding-top', 'padding-bottom', 'padding-left', 'padding-right', 'margin', 'margin-top', 'margin-bottom', 'margin-left', 'margin-right', 'gap', 'row-gap', 'column-gap', 'top', 'left', 'right', 'bottom']);
function roundSpacingToGrid(css) {
  return css.replace(/([^{}]+)\{([^{}]*)\}/g, (block, sel, body) => {
    if (!/:/.test(body)) return block;
    const decls = body.split(';').map((d) => {
      const m = d.match(/^(\s*)([a-z-]+)(\s*:\s*)(.+)$/);
      if (!m) return d;
      const [, lead, prop, colon, value] = m;
      if (!SPACING_PROPS.has(prop)) return d;
      if (/calc\(|clamp\(|var\(|max\(|min\(|env\(/.test(value)) return d;
      const nv = value.replace(/(-?\d+)px/g, (pxm, n) => {
        const v = parseInt(n, 10);
        if (Math.abs(v) <= 1) return pxm;
        const r = Math.round(Math.abs(v) / 8) * 8;
        return `${v < 0 ? '-' : ''}${r}px`;
      });
      return `${lead}${prop}${colon}${nv}`;
    });
    return `${sel}{${decls.join(';')}}`;
  });
}

// Fase 16 (M14): metric-compatible fallback @font-face per keluarga font.
// Metrik dihitung 12 Des 2026 (fontTools, rata-rata advance ASCII 32–126
// vs Liberation Sans sebagai proxy Arial): Space Grotesk 700 size-adjust
// 105.15% / ascent 93.58% / descent 27.77%; Inter 400 106.58% / 90.89% /
// 22.63%. Fallback dipakai saat Google Fonts tidak terjangkau — halaman
// tetap jalan dengan lebar baris yang nyaris sama (tanpa reflow besar).
// Metode yang sama, 13 Des 2026: Manrope pada wght 400 (bobot teks
// terbanyak di halaman) — size-adjust 103.27% / ascent 103.23% / descent
// 29.05%. Rumus terverifikasi ulang persis terhadap kedua titik data lama
// (105.15/93.58/27.77 dan 106.58/90.89/22.63): size-adjust =
// avgAdvance(webfont)/avgAdvance(Liberation) dan ascent/descent =
// (hhea/upm) / size-adjust. Satu angka fallback tidak bisa cocok untuk
// semua bobot variable font (103.27 @400 → 108.79 @700); 400 dipilih
// karena teks bodi adalah mayoritas kata di halaman.
// Geist, metode sama, 14 Des 2026 (Fase 30, M14 judge Lensa Timur):
// wght 400 size-adjust 101.42% / ascent 99.10% / descent 29.09%
// (rumus terverifikasi ulang persis terhadap Manrope di atas).
const FONT_FALLBACK_METRICS = {
  'Space Grotesk': { sizeAdjust: '105.15%', ascent: '93.58%', descent: '27.77%' },
  Inter: { sizeAdjust: '106.58%', ascent: '90.89%', descent: '22.63%' },
  Manrope: { sizeAdjust: '103.27%', ascent: '103.23%', descent: '29.05%' },
  Geist: { sizeAdjust: '101.42%', ascent: '99.10%', descent: '29.09%' },
};
function fontFallbackCss(contract) {
  const fams = (contract.type?.families ?? []).filter((f) => FONT_FALLBACK_METRICS[f]);
  if (fams.length === 0) return '';
  return '\n' + fams.map((f) => {
    const m = FONT_FALLBACK_METRICS[f];
    return `@font-face{font-family:'${f} Fallback';src:local('Arial'),local('Liberation Sans'),local('Arimo'),local('Helvetica Neue');size-adjust:${m.sizeAdjust};ascent-override:${m.ascent};descent-override:${m.descent};line-gap-override:0%}`;
  }).join('\n') + '\n';
}

// Self-host font (M14, kalibrasi 13 Des 2026): kontrak yang mendeklarasikan
// `type.fonts` — [{ family, file, weightRange: [min, max] }] dengan `file`
// path relatif terhadap direktori kontrak (mis. assets/fonts/*.woff2) —
// benar-benar memuat webfont-nya: satu @font-face per keluarga dengan src
// url() + font-display:swap. Sebelum ini compiler hanya menulis nama
// keluarga di font stack (dan preload tanpa @font-face tidak memuat
// apa-apa) — itulah akar M14 di Pangkas Kalimas.
function fontFaceCss(contract) {
  const fonts = Array.isArray(contract.type?.fonts) ? contract.type.fonts : [];
  if (fonts.length === 0) return '';
  return '\n' + fonts.map((f) => {
    const range = Array.isArray(f.weightRange) && f.weightRange.length === 2
      ? `${f.weightRange[0]} ${f.weightRange[1]}` : '400 700';
    return `@font-face{font-family:'${f.family}';src:url(${f.file}) format('woff2');font-weight:${range};font-style:normal;font-display:swap}`;
  }).join('\n') + '\n';
}

/** <link rel="preload" as="font"> untuk tiap font self-hosted yang dideklarasikan. */
function fontPreloadLinks(contract) {
  const fonts = Array.isArray(contract.type?.fonts) ? contract.type.fonts : [];
  return fonts.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${escapeAttr(f.file)}">`).join('\n');
}

function cssFor(contract, options = {}) {
  const tokens = contract.palette?.tokens ?? [];
  let vars;
  if (options.tokens) {
    // Fase 15C D2 (minimal compiler wiring): the token file is the
    // source of truth for the :root palette vars. Any mismatch between
    // the token file's primitive layer and the contract FAILS the
    // build (throw) — a stale token file must never silently ship.
    // Without options.tokens the path below is byte-identical to before.
    const prim = options.tokens?.color?.primitive ?? null;
    if (!prim || typeof prim !== 'object') {
      throw new Error('options.tokens tidak punya color.primitive — token file DTCG tidak valid');
    }
    for (const t of tokens) {
      const p = prim[t.name];
      if (!p) throw new Error(`token mismatch: primitif ${t.name} (kontrak) hilang di token file`);
      if (String(p.$value ?? '').toUpperCase() !== String(t.hex).toUpperCase()) {
        throw new Error(`token mismatch: ${t.name} kontrak ${t.hex} vs token file ${p.$value}`);
      }
    }
    for (const name of Object.keys(prim)) {
      if (!tokens.some((t) => t.name === name)) {
        throw new Error(`token mismatch: primitif ${name} (token file) tidak ada di kontrak`);
      }
    }
    vars = tokens.map((t) => `  --${t.name}:${prim[t.name].$value};`).join('\n');
  } else {
    vars = tokens.map((t) => `  --${t.name}:${t.hex};`).join('\n');
  }
  const theme = themeFor(contract);
  const type = contract.type ?? {};
  const scale = type.scale ?? {};
  const gutter = contract.spacing?.minSideGutterPx ?? 20;
  const labelLs = type.label?.letterSpacingEm ?? 0.12;
  const labelLsCss = labelLs < 1 ? String(labelLs).replace(/^0/, '') : String(labelLs);
  const selective = contract.motion?.mode === 'selective';
  // Fase 8 scroll fix: Lenis drives scrolling through programmatic
  // scrollTo() every frame, and CSS scroll-behavior:smooth hijacks each of
  // those into the browser's own smooth-scroll animation — which restarts
  // every frame, so the page crawls at ~120px/s while Lenis's internal
  // animatedScroll races to the target (measured: animated 9995 vs real
  // scrollY 508). Lenis's own docs forbid scroll-behavior:smooth. So when
  // Lenis is on, the page gets scroll-behavior:auto and Lenis owns the
  // smoothing; CSS smooth only applies to builds without Lenis.
  const lenisOn = contract.motion?.lenis?.enabled === true;
  const families = (type.families ?? ['system-ui']).join(', ');
  // A named family without a generic tail falls back to the browser
  // default when the webfont fails; always close the stack with a generic
  // (the repo validator's font check requires it for declared font deps).
  const GENERIC = ['serif', 'sans-serif', 'monospace', 'system-ui', 'cursive', 'fantasy'];
  // Fase 16 (M14): sisipkan keluarga fallback metrik-kompatibel tepat
  // setelah keluarga aslinya, agar teks tidak reflow saat webfont gagal.
  const stackParts = (type.families ?? ['system-ui']).flatMap((f) => (FONT_FALLBACK_METRICS[f] ? [f, `'${f} Fallback'`] : [f]));
  const stackJoined = stackParts.join(', ');
  const fontStack = families === 'system-ui'
    ? 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'
    : (GENERIC.some((g) => families.toLowerCase().includes(g)) ? stackJoined : `${stackJoined},system-ui,sans-serif`);
  // Fase 10 — Open Props fluid type scale (argyleink/open-props,
  // src/props.fonts.css, verified 2026-12-12): the compiler's hardcoded
  // fallbacks are now the fluid tokens, so a contract that declares no
  // scale still renders on the Open Props scale instead of the old
  // magic-number clamps.
  //   fluid-0: clamp(.75rem, 2vw, 1rem)   — small/label
  //   fluid-1: clamp(1rem, 4vw, 1.5rem)   — lead
  //   fluid-2: clamp(1.5rem, 6vw, 2.5rem) — H2
  //   fluid-3: clamp(2rem, 9vw, 3.5rem)   — H1 / display
  const h1Size = typeof scale.h1 === 'string' ? scale.h1 : 'clamp(2rem, 9vw, 3.5rem)';
  const h2Size = typeof scale.h2 === 'string' ? scale.h2 : 'clamp(1.5rem, 6vw, 2.5rem)';
  const displaySize = typeof scale.display === 'string' ? scale.display : h1Size;
  const basePx = scale.basePx ?? 17;
  const displayWeight = type.displayWeight ?? 900;
  // Unslop U3: tracking H1 -0.03em hanya bila ukuran maks >= 56px; di
  // bawah itu -0.02em. Deal proof: clamp maks 54px -> -0.02em.
  const h1MaxPx = (() => {
    const m = String(h1Size).match(/clamp\([^,]+,[^,]+,\s*([0-9.]+)px\)/);
    return m ? Number(m[1]) : 56;
  })();
  const h1Tracking = h1MaxPx >= 56 ? '-.03em' : '-.02em';
  // Proof experiment (starbucks: hierarki dari bobot + warna pada ukuran
  // yang sama): H2 boleh lebih ringan dari H1. Default = displayWeight
  // (perilaku lama tidak berubah bila kontrak tidak mendeklarasikannya).
  const h2Weight = type.h2Weight ?? displayWeight;
  // Fase 14 (C-11): wordmark fill/stroke come from the contract
  // (hero.wordmark.fill/stroke) when declared; otherwise from the hero
  // highlight colour, as before.
  const wmDecl = contract.hero?.wordmark ?? {};
  const hlHex = wmDecl.fill ?? contract.hero?.highlightColor ?? theme.signal;
  const hlFill = rgbTriplet(hlHex);
  const wordmarkFill = typeof wmDecl.fill === 'string' ? wmDecl.fill : (hlFill ? `rgba(${hlFill},.22)` : hlHex);
  const wordmarkStroke = typeof wmDecl.stroke === 'string' ? wmDecl.stroke : (hlFill ? `rgba(${hlFill},.9)` : hlHex);

  const scaffold = scaffoldFor(contract);
  // Binding layout deal (hutang Fase 23 — ditegakkan Fase 24, C-14):
  // layoutDeal memvalidasi deal dan THROW bila cacat (fail-closed).
  // cssFor hanya dipanggil dari jalur deal compileContract (dispatch di
  // atas sudah memastikan layout ada), jadi di sini layout tidak null.
  // options.layout dipakai bila compileContract sudah menghitungnya
  // (untuk warning gapPx yang digantikan); bila tidak ada, hitung di sini.
  const layout = options.layout !== undefined ? options.layout : layoutDeal(contract);
  // Fase 28 (Pekerja C): slot deal divalidasi di sini (dealSlots THROW
  // bila cacat, cermin layoutDeal di atas) — cssFor hanya dipanggil dari
  // jalur deal compileContract, yang sudah menghitungnya (options.slots).
  const slots = options.slots !== undefined ? options.slots : dealSlots(contract);
  // Fase 24 (C-12): chrome (header/footer) mengikuti band deal
  // per-section (hero/footer) — BUKAN selalu gelap.
  // color-scheme adalah setelan PAGE-level, jadi mengikuti tema
  // keseluruhan halaman menurut deal, bukan hanya hero: dark bila ADA
  // SATU SAJA section band gelap (form/kontrol native muncul di
  // section gelap — mis. form booking Kalimas di band gelap), light
  // hanya bila halaman seluruhnya terang. Ini yang ditegakkan gate
  // WDG DARK-01 (halaman dark-themed wajib color-scheme:dark):
  // aturan hero-saja (C-12 awal) gagal untuk halaman selang-seling
  // dengan hero terang — buktinya pipeline de-roda-pagi-proof ronde
  // 1–3: DARK-01 fail, satu-satunya stage gagal. Aturan ini konservatif
  // (hanya bisa over-declare dark, tidak pernah under-declare saat ada
  // permukaan gelap) dan tidak menyentuh gate-nya.
  const darkBandCount = (layout?.composition?.sections ?? []).filter((s) => s.band === 'dark').length;
  const pageDark = darkBandCount >= 1;
  const heroSection = (contract.sections ?? []).find((s) => s.layoutPattern === 'hero') ?? null;
  const heroDark = heroSection ? bandOfSection(contract, layout, heroSection) === 'dark' : false;
  const heroGap = heroSection ? gapForSection(contract, layout, heroSection) : layout.spacing.sectionPaddingPx;
  const footerSection = (contract.sections ?? []).find((s) => isFooterSection(s)) ?? null;
  const footerDark = footerSection ? bandOfSection(contract, layout, footerSection) === 'dark' : false;
  const hdrOn = heroDark ? 'var(--c-on-dark)' : 'var(--c-text)';
  const ftrOn = footerDark ? 'var(--c-on-dark)' : 'var(--c-text)';
  const framing = contract.hero?.framing;
  // Fase 15C (merge, F01): semua warna/font di luar :root HARUS lewat token.
  // Token turunan di bawah ini menampung setiap literal warna yang dulu
  // ditulis mentah di CSS (shadow, gradien, panel) + font stack body.
  // --grad-dark-* diturunkan dari theme.darkRgb (sama dengan v.theme di
  // cssScaffold); --wordmark-* dari nilai wordmark yang dihitung di atas.
  const stampId = String(contract.project ?? 'site').replace(/\*\//g, '').replace(/\s+/g, ' ').trim();
  const rootExtra = `  --font-body:${fontStack};
  --ink-0:rgba(0,0,0,0);
  --ink-20:rgba(0,0,0,.2);
  --ink-25:rgba(0,0,0,.25);
  --ink-28:rgba(0,0,0,.28);
  --ink-35:rgba(0,0,0,.35);
  --ink-50:rgba(0,0,0,.5);
  --ink-55:rgba(0,0,0,.55);
  --ink-60:rgba(0,0,0,.6);
  --paper-12:rgba(255,255,255,.12);
  --paper-25:rgba(255,255,255,.25);
  --grad-dark-0:rgba(${theme.darkRgb},0);
  --grad-dark-55:rgba(${theme.darkRgb},.55);
  --wordmark-fill:${wordmarkFill};
  --wordmark-stroke:${wordmarkStroke};
  --panel-error-bg:#FDECE4;
  --panel-confirm-bg:#EAF3E8;`;
  // Fase 15C (merge, F14): baris pertama CSS adalah stamp build.
  const css = `/* ADES \u00b7 ${stampId} \u00b7 schema v2.7 */
:root{
${vars}
${rootExtra}
  --c-bg:${theme.bg};
  --c-text:${theme.text};
  --c-dark:${theme.dark};
  --c-surface:${theme.surface};
  --c-field:${theme.field};
  --c-on-field:${theme.onField};
  --c-muted:${theme.muted};
  --c-muted-on-dark:${theme.mutedOnDark};
  --c-signal:${theme.signal};
  --c-signal-on-dark:${theme.signalOnDark};
  --c-signal-on-surface:${theme.signalOnSurface};
  --c-on-dark:${theme.onDark};
  --c-on-signal:${theme.onSignal};
  --c-wa:${theme.wa};
  --c-on-wa:${theme.onWa};
  /* Fase 15C (merge, WDG DARK-01) — DIHAPUS Fase 24 (C-12): chrome
     tidak lagi selalu gelap. color-scheme mengikuti tema keseluruhan
     halaman menurut deal (pageDark: ada section band gelap -> dark;
     halaman seluruhnya terang -> light) — lihat perhitungan pageDark
     di atas. theme-color tetap mengikuti band hero. */
  color-scheme:${pageDark ? 'dark' : 'light'};
}
${fontFaceCss(contract)}${fontFallbackCss(contract)}*{box-sizing:border-box}
html{scroll-behavior:${selective && !lenisOn ? 'smooth' : 'auto'};scroll-padding-top:76px}
/* Fase 15C (merge, hallmark F04 + WDG SAFE-02): overflow-x:clip HANYA di
   body — BUKAN di html. Terbukti A/B 12 Des: clip di html merusak reveal
   GSAP ScrollTrigger untuk galeri horizontal (figure ketiga tetap
   opacity:0) sehingga gambar lazy roda-pagi-harga.png tidak pernah
   dimuat (naturalWidth 0 setelah scroll penuh); body saja memuat normal
   (1440). F04/SAFE-02 menerima body saja (selector html|body). */
body{overflow-x:clip}
section[id]{scroll-margin-top:76px}
h1,h2{text-wrap:balance}
a,button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
body{margin:0;font-family:var(--font-body);background:var(--c-bg);color:var(--c-text);font-size:${basePx}px;line-height:1.55;min-height:100dvh}
h1,h2,h3{line-height:1.08;margin:0}
p{margin:0}
a{color:inherit}
img{display:block;max-width:100%;height:auto}
/* Fase 15C (merge, CM02): state disabled terlihat — kontrol nonaktif
   meredup + kursor not-allowed, pasangan dari :focus-visible di atas. */
:disabled{opacity:.55;cursor:not-allowed}
:focus-visible{outline:3px solid var(--c-text);outline-offset:2px;box-shadow:0 0 0 5px var(--c-bg)}
.todo{border:2px dashed var(--c-muted);border-radius:4px;padding:12px 16px;color:var(--c-muted);font-size:14px;margin:12px 0}
.visually-hidden{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;line-height:0}
.hero h1.visually-hidden{line-height:0}

.skip-link{position:absolute;left:-9999px;top:0;background:var(--c-dark);color:var(--c-on-dark);font-weight:800;padding:12px 16px;z-index:100}
.skip-link:focus{left:8px}
`
    + cssScaffold(scaffold, { gutter, theme })
    + `/* header — fixed (Fase 16): strip dihapus, header menempel di atas
   halaman; clearance datang dari padding section (gap ≥120px desktop),
   bukan dari header in-flow.
   Fase 24 (C-12): header mengikuti band hero yang di-deal (LY-C1) —
   hero gelap -> chrome gelap, hero terang -> chrome terang. */
header.site{background:${heroDark ? 'var(--c-dark)' : 'var(--c-bg)'};color:${hdrOn};position:fixed;top:0;left:0;right:0;z-index:20}
header.site .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:20px;min-height:56px}
.brand{font-weight:900;font-size:20px;letter-spacing:${labelLsCss}em;text-decoration:none;text-transform:uppercase;display:inline-flex;align-items:center;min-height:44px}
.brand b{color:${hdrOn}}
nav.main{margin-left:auto;display:flex;gap:4px}
nav.main a{color:${hdrOn};text-decoration:none;font-size:15px;font-weight:600;padding:12px 10px;min-height:44px;display:inline-flex;align-items:center;transition:opacity .15s ease}
header.site .cta{flex-shrink:0}
/* In-page button (ink pill, NOT signal orange — the signal budget is spent
   on the six structural placements, so section CTAs use ink). Shared by the
   price-board and hours buttons. This rule MUST precede .cta: the hero CTA
   carries both classes ("cta btn", for the v2.3 button kind), and .cta's
   orange background must win over .btn's ink one. */
/* Fase 31: label tombol panjang (uppercase + letter-spacing) dengan
   white-space:nowrap melebarkan halaman di viewport sempit — dulu
   ditambal sempit di .faq-cta saja (435px di 390px), lalu hero CTA
   Lensa Timur "CEK STOK LEWAT WHATSAPP" overflow 320px (qa-site
   CRITICAL) setelah delta font Geist->Manrope. Perbaikan umum:
   tombol tidak boleh melebihi kontainernya dan label boleh wrap —
   tampilan satu baris tidak berubah bila label muat. */
.btn{display:inline-flex;align-items:center;min-height:48px;background:var(--c-dark);color:var(--c-on-dark);font-weight:900;text-transform:uppercase;font-size:16px;letter-spacing:${labelLsCss}em;padding:12px 22px;border-radius:10px;text-decoration:none;max-width:100%;white-space:normal;text-align:center;transition:transform .25s ease}
.cta{display:inline-flex;align-items:center;min-height:48px;background:var(--c-signal);color:var(--c-on-signal);font-weight:900;text-transform:uppercase;font-size:16px;letter-spacing:${labelLsCss}em;padding:12px 22px;border-radius:10px;text-decoration:none;max-width:100%;white-space:normal;text-align:center;${selective ? 'transition:transform .25s ease' : ''}}
/* Fase 15C (merge, emilkowalski M05): .cta HANYA menganimasikan transform —
   box-shadow dihapus dari transition DAN dari :hover (angkat cukup dari
   translateY; bayangan yang ikut beranimasi = motion yang tidak perlu). */
.ghost{display:inline-flex;align-items:center;min-height:48px;border:2px solid var(--c-on-dark);color:var(--c-on-dark);font-weight:800;text-transform:uppercase;font-size:16px;letter-spacing:${labelLsCss}em;padding:12px 20px;border-radius:10px;text-decoration:none;max-width:100%;white-space:normal;text-align:center;transition:transform .25s ease}
/* Fase 15C (merge, emilkowalski M07): umpan balik tekan — semua tombol
   mengecil 3% saat :active, bukan hanya saat hover. */
.btn:active,.cta:active,.ghost:active{transform:scale(0.97)}

/* hero — full-bleed photo field with overlapping ink panel */
.hero{position:relative;background:var(--c-dark);color:var(--c-on-dark);overflow:hidden;min-height:100svh}
.kicker{font-size:16px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--c-on-dark)}
.hero h1{font-size:${h1Size};font-weight:${displayWeight};text-transform:uppercase;letter-spacing:${h1Tracking};line-height:1.05;margin:12px 0 0;max-width:16ch;overflow-wrap:break-word;min-width:0}
.hero h1 .line{display:block}
.hero h1 .hl{color:var(--c-signal-on-dark)}
.hero h1 .lead{color:${tokenVar(contract, contract.hero?.highlightColor)}}
.hero h1 br{display:none}
/* Annotated hero photo: expert dots + labels over the
   photo, toggled by the round eye button; off until the visitor opens it. */
.eye-toggle{position:absolute;top:16px;left:16px;z-index:3;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--c-signal);border:1px solid var(--c-signal);color:var(--c-on-signal);cursor:pointer;box-shadow:0 4px 16px var(--ink-35)}
.eye-toggle[aria-pressed="true"]{background:var(--c-dark);color:var(--c-signal);border-color:var(--c-signal)}
.hero-anno{position:absolute;inset:0;z-index:2;pointer-events:none}
.anno-dot{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:var(--c-signal);border:2px solid var(--c-on-dark);box-shadow:0 0 0 4px var(--ink-25)}
.anno-label{position:absolute;transform:translate(14px,-50%);font-size:12px;font-weight:800;letter-spacing:0;color:var(--c-on-dark);text-shadow:0 1px 6px var(--ink-60);white-space:nowrap}
.hero-sub{max-width:56ch;color:var(--c-on-dark);font-size:17px;margin-top:12px}
.hero-facts{margin-top:16px;display:flex;flex-wrap:wrap;gap:10px 28px;color:var(--c-on-dark);font-size:15px;align-items:center}
.hero-facts b{color:var(--c-on-dark)}
.status{display:inline-flex;align-items:center;min-height:32px;background:var(--c-wa);color:var(--c-on-wa);font-weight:800;font-size:16px;text-transform:uppercase;letter-spacing:${labelLsCss}em;padding:6px 12px;border-radius:999px}
.hero-cta{margin-top:20px;display:flex;flex-wrap:wrap;gap:14px;align-items:center}

/* sections */
.section-head{margin-bottom:36px;max-width:60ch}
.section-head.center{margin-left:auto;margin-right:auto;text-align:center}
.section-head h2{font-size:${h2Size};font-weight:${h2Weight};text-transform:uppercase;letter-spacing:-.02em;overflow-wrap:break-word;min-width:0}
.section-head p{margin-top:10px;color:var(--c-muted)}
.on-dark .section-head p{color:var(--c-on-dark)}
hr.divider{border:0;border-top:2px solid var(--c-text);margin:0 0 32px;height:0}
.kicker-dark{color:var(--c-text)}

/* services — price board */
.services{background:var(--c-bg)}
.svc-group{padding-top:8px}
/* Ink rule between the service groups (a real <hr>, not a border: the
   v2.3 component-kind count reads elements, and the rule is the section's
   divider component). The first rule sits directly under the section head. */
.services hr.divider{border:0;border-top:3px solid var(--c-text);margin:36px 0 0;height:0}
.services hr.divider:first-of-type{margin-top:0}
.services .btn{margin-top:36px}
.svc-group h3{font-size:16px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--c-muted);margin:0 0 4px}
.svc{display:flex;align-items:baseline;gap:16px;padding:18px 0;border-bottom:2px solid var(--c-text);${selective ? 'transition:transform .3s ease' : ''}}
.svc-name{font-weight:800;font-size:19px}
.svc-desc{color:var(--c-muted);font-size:16px;margin-top:2px}
.svc-price{margin-left:auto;font-size:clamp(24px,3.4vw,34px);font-weight:900;white-space:nowrap}
.svc-note{font-size:13px;color:var(--c-muted);margin-top:4px}
.svc-note b{color:var(--c-text)}

/* steps — photo-led.
   Fase 24 (C-07): section steps TIDAK lagi membawa latar gelap sendiri —
   terang/gelap HANYA dari komposisi deal (layoutCss). Nilai default di
   bawah adalah sisi TERANG (teks --c-text); sisi GELAP di-override blok
   band layoutCss. */
.steps-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:48px;align-items:stretch}
.steps-photo{margin:0;border-radius:4px;overflow:hidden}
.steps-photo img{width:100%;height:100%;object-fit:cover;min-height:320px}
.steps-photo figcaption{background:var(--c-surface);color:var(--c-on-dark);font-size:13px;padding:10px 14px}
.step{padding:22px 0;border-bottom:2px solid var(--c-surface)}
.step:first-child{padding-top:0}
.step-num{font-size:clamp(34px,4vw,48px);font-weight:900;color:var(--c-text);line-height:1}
.step h3{font-size:20px;font-weight:800;margin:8px 0 4px;text-transform:none}
.step p{color:var(--c-text);font-size:16px;max-width:52ch}
.steps-rule{height:4px;background:var(--c-text);border:0;margin:0}

/* process — photo-less numbered steps (Fase 6B) */
.process{background:var(--c-bg)}
.process-list{list-style:none;margin:0;padding:0}
.process-list .pstep{padding:22px 0;border-bottom:2px solid var(--c-text)}
.process-list .pstep:first-child{padding-top:0}
.pstep-num{font-size:clamp(34px,4vw,48px);font-weight:900;color:var(--c-text);line-height:1;font-variant-numeric:tabular-nums}
.pstep h3{font-size:20px;font-weight:800;margin:8px 0 4px}
.pstep p{color:var(--c-muted);font-size:16px;max-width:52ch}
/* sticky scrollytelling process: big number + rail pinned left,
   steps scroll past on the right; static single column under 861px. */
.process-sticky{display:grid;grid-template-columns:320px 1fr;gap:48px;align-items:start}
.process-pin{position:sticky;top:88px}
.process-big{font-size:clamp(72px,9vw,120px);font-weight:900;line-height:1;color:var(--c-text);font-variant-numeric:tabular-nums}
.process-now{font-size:13px;font-weight:800;letter-spacing:0;color:var(--c-muted);margin-top:12px}
.process-rail{height:4px;background:var(--c-text);margin:0 0 8px}
.process-track{width:4px;height:160px;background:var(--c-muted);opacity:.35;border-radius:99px;margin-top:16px;overflow:hidden}
.process-fill{display:block;width:100%;height:25%;background:var(--c-signal);border-radius:99px;transition:height .3s ease}
.process-steps{list-style:none;margin:0;padding:0}
.process-steps .pstep{padding:28px 0;border-bottom:2px solid var(--c-text);min-height:180px}
.process-steps .pstep:first-child{padding-top:0}

/* card grids (Fase 6B): service cards, barber cards, rule cards */
.cards{display:grid} /* kolom + gap diikat deal di layoutCss (Fase 24 C-15) */
/* Fase 18 (hallmark Floor 5, F17): grid items must be shrinkable —
   min-width:0 on the items is the guard that lets long content shrink
   instead of blowing the track out.
   Fase 24 (C-15): kolom TIDAK LAGI auto-fit + track minimum legacy —
   jumlah kolom + gutter datang dari deal.layout.grid (repeat(N,
   minmax(0,1fr)), anak span 2, mobile 1fr). Komentar lama soal track
   minima yang mengatur jumlah kolom sudah tidak berlaku. */
.cards>*,.case-studies .cases>*,.refs>*,.showcase-grid>*,.figures>*{min-width:0}
.card{background:var(--c-field);border:2px solid var(--c-text);border-radius:16px;padding:24px;display:flex;flex-direction:column;gap:8px}
.card.featured{border-color:var(--c-signal);box-shadow:0 0 0 2px var(--c-signal)}
.card h3{font-size:20px;font-weight:800}
.card .price{font-size:clamp(24px,3.4vw,32px);font-weight:900}
.card .dur{font-size:14px;color:var(--c-muted);font-weight:700}
.card p{color:var(--c-muted);font-size:16px}
.card .note{display:inline-block;align-self:flex-start;background:var(--c-signal);color:var(--c-on-signal);font-size:12px;font-weight:800;letter-spacing:0;padding:4px 10px;border-radius:12px}
.card .card-photo{width:100%;height:220px;object-fit:cover;border-radius:12px}
.card .card-flag{display:inline-block;align-self:flex-start;background:var(--c-signal);color:var(--c-on-signal);font-size:12px;font-weight:800;text-transform:uppercase;padding:4px 10px;border-radius:12px;margin:0 0 8px}
.card .pick{margin-top:auto;padding-top:12px;font-weight:800;font-size:14px;letter-spacing:0}
.card .handles{font-size:14px;color:var(--c-muted)}
.card .stat{font-size:clamp(28px,4vw,40px);font-weight:900;line-height:1.1}
.rules-grid .card.lead{grid-column:1 / -1}
/* proof strip (Fase 11, C1): a horizontal stat strip, not a card grid —
   flex row with a signal rule per stat; wraps on narrow screens */
.proof-strip .strip{display:flex;flex-wrap:wrap;gap:32px;margin-top:8px}
.proof-strip .proof-stat{flex:1 1 200px;min-width:200px;border-left:3px solid var(--c-signal);padding-left:20px}
.proof-strip .proof-stat .stat{font-size:clamp(28px,4vw,40px);font-weight:900;line-height:1.1}
/* Fase 17 (brand stance): proof numbers are tabular — checkable figures must not wobble when read. */
.ledger-price,.proof-stat .stat,.showcase-fact{font-variant-numeric:tabular-nums}
.proof-strip .proof-stat p{color:var(--c-muted);font-size:16px}
.dim-note{display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin-top:32px;font-size:16px;font-weight:800}
.dim-note .dim-track{flex:1;min-width:24px;height:2px;background:var(--c-text);position:relative}
.dim-note .dim-track::before,.dim-note .dim-track::after{content:"";position:absolute;top:-5px;width:2px;height:12px;background:var(--c-text)}
.dim-note .dim-track::before{left:0}
.dim-note .dim-track::after{right:0}
.dim-note .dim-label{letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--c-muted);white-space:nowrap}

/* inside the workshop */
.workshop{background:var(--c-bg)}
.figures{display:grid;grid-template-columns:1.2fr 1fr;gap:24px}
.figures figure{margin:0}
.figures figure img{width:100%;height:280px;object-fit:cover;border-radius:4px;${selective ? 'transition:transform .5s ease' : ''}}
.hero-photo img{will-change:transform}
@media (prefers-reduced-motion: reduce){.svc,.cta,.figures img{transition:none}}
.figures figcaption{font-size:13px;color:var(--c-muted);padding:10px 2px 0}

/* Device mockups (Fase 10) — Flowbite device-mockups.md, translated from
   Tailwind utilities to vanilla CSS. The pattern is the frame, not the
   classes: a laptop frame is an 8px ink border with a rounded top and a
   base bar with a centred notch; a phone frame is a 14px ink border with
   a large radius, a top notch bar, side buttons, and a shadow. The
   screenshot fills the screen area (object-fit:cover) at its natural
   aspect — desktop shots are 16:10, the mobile shot is 390:844.
   The <a> wrapping the mockup is the PhotoSwipe trigger; the figcaption
   stays outside the link. Higher-specificity img rules below beat the
   generic .figures img height (280px / 220px) — the frame, not the grid,
   decides the image box. */
.figures{align-items:start}
.figures .mockup{display:block;position:relative;background:var(--c-field);overflow:hidden}
.figures .mockup-screen{display:block;overflow:hidden}
.figures figure .mockup-screen img{width:100%;height:100%;object-fit:cover;display:block}
.mockup-laptop{border:8px solid var(--c-text);border-radius:12px 12px 0 0}
.mockup-laptop .mockup-screen{aspect-ratio:16/10}
.mockup-base{position:relative;height:17px;max-width:116%;margin:0 -8%;background:var(--c-text);border-radius:0 0 12px 12px}
.mockup-base .mockup-notch{position:absolute;left:50%;top:0;transform:translateX(-50%);width:96px;height:8px;background:var(--c-field);border-radius:0 0 8px 8px}
.mockup-phone{max-width:260px;margin:0 auto;border:14px solid var(--c-text);border-radius:28px;box-shadow:0 12px 32px var(--ink-28)}
.mockup-phone .mockup-notch{position:absolute;left:50%;top:0;transform:translateX(-50%);width:96px;height:14px;background:var(--c-text);border-radius:0 0 12px 12px;z-index:2}
.mockup-phone .mockup-btn{position:absolute;width:3px;background:var(--c-text);border-radius:8px;z-index:2}
.mockup-phone .mockup-btn.left1{left:-17px;top:72px;height:32px}
.mockup-phone .mockup-btn.left2{left:-17px;top:124px;height:46px}
.mockup-phone .mockup-btn.right{right:-17px;top:142px;height:64px}
.mockup-phone .mockup-screen{aspect-ratio:9/16}
.mockup-phone .mockup-screen img{object-position:top}
.figures a.pswp-link{display:block;text-decoration:none}
.figures a.pswp-link:focus-visible{outline-offset:4px}

/* testimonials (Fase 6B) — Fase 13: stacked editorial quotes, NOT a card
 * grid. Three quotes in a row of cards share Kenapa's layout signature
 * (3 children, grid) and trip the v2.3 rhythm gate; stacked full-width
 * quotes are a genuinely different rhythm — a rhythm break, as the
 * Fase 11 learning (testimonial-rhythm-break) intends. */
.quotes{display:flex;flex-direction:column;gap:24px}
.quote{background:var(--c-field);border:2px solid var(--c-text);border-radius:4px;padding:24px;margin:0}
.quote blockquote{margin:0;font-size:20px;line-height:1.45}
.quote figcaption{margin-top:16px;font-size:14px;color:var(--c-muted)}
.quote figcaption b{color:var(--c-text)}
.quote .outcome{display:block;margin-top:8px;font-weight:700;color:var(--c-text)}
.quote .context{margin-top:8px;font-size:16px;color:var(--c-muted)}
.quote .rating{margin-top:8px;font-weight:800;color:var(--c-text)}

/* Fase 13: "Contoh" badges — fictional illustrations, labelled on the
 * page. Ink text on the light field (the signal orange alone is 2.88:1
 * on white, too low for small text), signal colour only as the border. */
.example-badge{display:inline-block;margin-top:8px;padding:2px 10px;border:1.5px solid var(--c-signal);border-radius:8px;color:var(--c-text);font-size:12px;font-weight:700;letter-spacing:0}
.example-note{margin-top:12px;font-size:16px;color:var(--c-muted)}

/* case studies (Fase 13) */
.case-studies .cases{display:grid} /* kolom + gap diikat deal di layoutCss (Fase 24 C-15) */
.case{background:var(--c-field);border:2px solid var(--c-text);border-radius:4px;padding:24px}
.case h3{font-size:19px;font-weight:800}
.case-kind{font-size:13px;letter-spacing:0;color:var(--c-muted);margin-top:6px}
.case p{margin-top:10px;font-size:16px;line-height:1.5}
.case-result{font-size:20px;font-weight:900}
.case .case-timeline{font-size:16px;color:var(--c-muted)}
.case .case-quote{margin:10px 0 0;font-size:18px;font-style:italic;line-height:1.45}

/* cta band (Fase 6B) — Fase 24 (C-12): band TIDAK lagi selalu gelap;
   latar + warna teks HANYA dari komposisi deal (layoutCss). Tagline
   mewarisi warna section (terang -> --c-text, gelap -> --c-on-dark
   via override band). */
.cta-band{text-align:center}
.cta-band .section-head{margin-left:auto;margin-right:auto;text-align:center}
.cta-band .tagline{margin-top:16px;font-size:16px}
.cta-band .cta-row{margin-top:24px;display:flex;flex-wrap:wrap;gap:14px;justify-content:center}

/* reference grid (Fase 6B): the "Dibangun Dengan" wall */
.refs{display:grid} /* kolom + gap diikat deal di layoutCss (Fase 24 C-15) */
.ref-card{background:var(--c-field);border:2px solid var(--c-text);border-radius:16px;padding:20px}
.ref-card h3{font-size:17px;font-weight:800}
.ref-card .ref-component{font-size:16px;color:var(--c-muted);margin-top:6px}
.ref-card .ref-state{font-size:13px;font-weight:800;letter-spacing:0;margin-top:10px}
.ref-card a{display:inline-block;margin-top:10px;font-size:13px;word-break:break-all}
.ref-card .ref-icon{display:block;width:24px;height:24px;margin-bottom:10px;color:var(--c-text)}
.ref-card .ref-icon svg{display:block}

/* showcase (Fase 17): the proof room — live sites, no images */
.showcase-grid{display:grid} /* kolom + gap diikat deal di layoutCss (Fase 24 C-15) */
.showcase-card{background:var(--c-field);border:2px solid var(--c-text);border-radius:16px;padding:24px}
.showcase-card.featured{grid-column:1/-1;padding:32px}
.showcase-card h3{font-size:20px;font-weight:800}
.showcase-card.featured h3{font-size:clamp(28px,4vw,40px);font-weight:900}
.showcase-kind{font-size:16px;color:var(--c-muted);margin-top:6px}
.showcase-fact{font-size:20px;font-weight:900;margin-top:12px;font-variant-numeric:tabular-nums}
.showcase-card.featured .showcase-fact{font-size:clamp(22px,3vw,28px)}
.showcase-detail{font-size:16px;color:var(--c-muted);margin-top:8px;line-height:1.5}
.showcase-link{display:inline-flex;align-items:center;gap:8px;margin-top:16px;font-size:16px;font-weight:800;color:var(--c-text)}
.showcase-link svg{width:20px;height:20px;flex:none}
/* Fase 17: the featured card is full-width — on desktop its verdict
   fact becomes a right-hand score column so the card is not half
   empty (first v12 screenshot: content filled only the left half).
   Single column below 861px (mobile keeps the stacked order). */
@media (min-width:861px){
.showcase-card.featured{display:grid;grid-template-columns:1.15fr .85fr;column-gap:48px;align-items:center}
.showcase-card.featured h3,.showcase-card.featured .showcase-kind,.showcase-card.featured .showcase-detail,.showcase-card.featured .showcase-link{grid-column:1}
.showcase-card.featured .showcase-fact{grid-column:2;grid-row:1/span 4;margin-top:0;text-align:right;font-size:clamp(32px,4vw,48px)}
}

/* threejs-signature-scene (Fase 8): one WebGL stage + static fallback image */
.three-stage{position:relative;width:100%;height:70vh;min-height:420px;border-radius:8px;overflow:hidden;background:var(--c-dark)}
.three-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.three-stage .three-fallback{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none}
.three-note{font-size:13px;color:var(--c-muted);margin-top:12px}

/* faq — native <details> accordion, no JS (v2.7 proof.faqMin) */
.faq{margin-top:40px;border-top:2px solid var(--c-text);padding-top:24px}
.faq h3{font-size:20px;font-weight:800;margin:0 0 4px}
.faq .lede{color:var(--c-muted);font-size:16px;margin-bottom:8px}
.faq details{border-bottom:2px solid var(--c-text);padding:14px 0}
.faq summary{font-weight:800;font-size:17px;cursor:pointer;min-height:44px;display:flex;align-items:center;transition:opacity .15s ease}
.faq details p{color:var(--c-muted);font-size:16px;margin-top:8px;max-width:62ch}
/* A <p> inside a CLOSED <details> still has a full layout box (Chrome
   lays it out as if open) and overlaps the next <summary> — users see
   nothing (content-visibility:hidden), but the box is real. Hide it so
   the layout matches what is painted. */
.faq details:not([open]) p{display:none}
.faq-cta{margin-top:28px}
/* The FAQ CTA label is long; .btn is white-space:nowrap, so at 390px
   it would overflow the viewport (measured 435px scrollWidth). Let the
   label wrap to two lines instead of widening the page. */
.faq-cta .btn{white-space:normal;text-align:center;line-height:1.35}

/* hours — Fase 24 (C-07): section jam-lokasi TIDAK lagi membawa latar
   gelap bawaan (.hours) — terang/gelap HANYA dari komposisi deal
   (layoutCss). Nilai default di bawah adalah sisi TERANG (border
   --ink-20, closed-day --c-signal, closed-time --c-muted); sisi GELAP
   di-override blok band layoutCss. Padding section mobile 56px DIHAPUS
   (Fase 24 C-04, kekosongan bukti). */
.hours-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:48px}
.timetable{width:100%}
.timetable .row{display:flex;align-items:baseline;gap:16px;padding:16px 0;border-bottom:2px solid var(--ink-20)}
.timetable .day{font-weight:800;text-transform:uppercase}
.timetable .time{margin-left:auto;font-size:clamp(20px,3vw,28px);font-weight:900;font-variant-numeric:tabular-nums}
.timetable .closed .day{color:var(--c-signal)}
.timetable .closed .time{color:var(--c-muted);text-decoration:line-through}
.address{font-size:18px}
.address a{display:inline-block;min-height:24px}
.address .big{font-size:clamp(24px,3.4vw,34px);font-weight:900;line-height:1.3;margin:8px 0 12px}
.maps-link,.contact-block{margin-top:16px;font-size:16px}
.maps-link a,.contact-block a{display:inline-block;min-height:24px}
.contact-block b{display:block;font-size:14px;font-weight:800;letter-spacing:0}
/* Hairline rule closing the hours band — sisi TERANG default; sisi
   gelap di-override blok band layoutCss (Fase 24 C-07). */
.hours hr.divider{border:0;border-top:2px solid var(--ink-20);margin:36px 0 0;height:0}
.hours .btn{margin-top:24px}

/* form */
.order{background:var(--c-bg)}
.order-grid{display:grid;grid-template-columns:1fr 1.2fr;gap:48px;align-items:start}
/* Generic form (Fase 6B round 3): form left, summary aside right — the
   original's 1.55fr/1fr split, summary out of the <form> (qa-site reads
   any .summary inside the form as a confirmation). */
.order-grid.generic{grid-template-columns:1.55fr 1fr}
.order-aside{display:flex;flex-direction:column;gap:24px;position:sticky;top:88px}
.rules{font-size:16px}
.rules li{margin-bottom:10px}
.rules ul{margin:0;padding-left:20px}
.mini-hours{margin-top:24px;border-top:2px solid var(--c-text);padding-top:16px;font-size:15px}
.mini-hours .row{display:flex;justify-content:space-between;padding:6px 0}
.mini-hours .closed{color:var(--c-text);font-weight:800}
/* Form booking: field SELALU putih (--c-field) di semua tema, jadi teks di
   dalamnya HARUS gelap sendiri (color:var(--c-on-field)) — jangan mewarisi
   warna section. Tanpa ini, bila section booking band-nya gelap (layout
   deal: booking dark), legend/label di dalam form mewarisi putih di atas
   field putih = kontras 1:1, tidak terlihat (qa-site 5 MAJOR di run
   spacing-rederive-proof: "1 | Pilih layanan" dst.). Di section terang
   tidak ada perubahan visual (warna warisan memang sudah gelap). Aturan
   yang sama sudah dipakai .quote/.case (color:var(--c-on-field)). */
form.booking{background:var(--c-field);color:var(--c-on-field);border:2px solid var(--c-text);border-radius:4px;padding:28px}
.field{margin-bottom:20px}
.field label{display:block;font-weight:800;font-size:15px;margin-bottom:6px}
.field select,.field input{width:100%;min-height:48px;font:inherit;padding:10px 12px;border:2px solid var(--c-text);border-radius:8px;background:var(--c-field);color:var(--c-text)}
.field .hint{font-size:13px;color:var(--c-muted);margin-top:4px}
.price-live{display:flex;align-items:baseline;justify-content:space-between;border-top:2px solid var(--c-text);padding-top:16px;margin-bottom:20px}
.price-live .label{font-weight:800;font-size:14px;letter-spacing:0}
.price-live .value{font-size:clamp(26px,3.6vw,36px);font-weight:900}
button.submit{width:100%;min-height:52px;background:var(--c-signal);color:var(--c-on-signal);border:0;border-radius:10px;font:inherit;font-weight:900;text-transform:uppercase;font-size:16px;letter-spacing:${labelLsCss}em;cursor:pointer;transition:transform .25s ease}
button.submit.wa{background:var(--c-wa);color:var(--c-on-wa)}
button.submit.success{background:var(--c-wa);color:var(--c-on-wa)}
.error-panel,.confirm-panel{border:2px solid var(--c-text);border-radius:16px;padding:18px 20px;margin-bottom:20px;color:var(--c-dark)}
.error-panel{background:var(--panel-error-bg)}
.error-panel h3,.confirm-panel h3{font-size:17px;margin-bottom:8px}
.error-panel ul{margin:0;padding-left:20px}
.confirm-panel{background:var(--panel-confirm-bg)}
.confirm-panel p{margin-bottom:6px}
.confirm-panel .demo-note,.error-panel .demo-note{color:var(--c-dark)}
.demo-note{font-size:13px;color:var(--c-muted);margin-top:14px}
/* option grids (Fase 6B): service / barber / time-slot pickers */
.opt-group{border:0;margin:0 0 20px;padding:0}
.opt-group legend{font-weight:800;font-size:15px;margin-bottom:8px;padding:0}
.opt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.opt-grid label{position:relative;display:block}
.opt-grid input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.opt-card{display:flex;flex-direction:column;gap:2px;border:2px solid var(--c-text);border-radius:16px;padding:12px 14px;cursor:pointer;font-size:15px;background:var(--c-field);color:var(--c-text);min-height:48px}
.opt-card b{font-size:15px}
.opt-card span{font-size:13px;color:var(--c-muted)}
.opt-grid input:checked + .opt-card{border-color:var(--c-signal);box-shadow:0 0 0 2px var(--c-signal)}
.opt-grid input:focus-visible + .opt-card{outline:3px solid var(--c-text);outline-offset:2px}
.slots-grid{grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}
.slots-grid .opt-card{align-items:center;justify-content:center;text-align:center;font-weight:800}
/* live summary + completeness meter (Fase 6B) */
.summary{border:2px solid var(--c-text);border-radius:4px;padding:20px;margin-bottom:20px;background:var(--c-bg)}
.summary h3{font-size:17px;font-weight:800;margin-bottom:12px}
.summary .sum-row{display:flex;justify-content:space-between;gap:16px;padding:8px 0;border-bottom:1px solid var(--c-muted)}
.summary .sum-row span{color:var(--c-muted);font-size:14px;font-weight:700;letter-spacing:0}
.summary .sum-row strong{text-align:right}
.summary .sum-total{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:14px 0 4px}
.summary .sum-total strong{font-size:clamp(26px,3.6vw,34px);font-weight:900}
.meter-wrap{margin-top:14px}
.meter-label{font-size:13px;color:var(--c-muted)}
.meter{height:8px;background:var(--c-muted);opacity:.35;border-radius:99px;margin-top:8px;overflow:hidden}
.meter i{display:block;height:100%;width:100%;background:var(--c-signal);border-radius:99px;transform:scaleX(0);transform-origin:left;transition:transform .3s ease}
.meter i.full{background:var(--c-wa)}
.summary .sum-note{font-size:13px;color:var(--c-muted);margin-top:14px;line-height:1.6}
/* Dark summary panel (sticky aside): these MUST come after the base
   .summary rules above — equal specificity, later wins — or the light
   muted/steel colours win on the dark panel (2.26:1). */
.summary-dark{background:var(--c-dark);color:var(--c-on-dark);border-color:var(--c-dark)}
.summary-dark h3{color:var(--c-on-dark)}
.summary-dark .sum-row span{color:var(--c-muted-on-dark)}
.summary-dark .sum-row strong{color:var(--c-on-dark)}
.summary-dark .sum-total span{color:var(--c-muted-on-dark)}
.summary-dark .sum-total strong{color:var(--c-signal-on-dark)}
.summary-dark .meter-label{color:var(--c-muted-on-dark)}
.summary-dark .meter i{background:var(--c-signal-on-dark)}
.summary-dark .meter i.full{background:var(--c-wa)}
.summary-dark .sum-note{color:var(--c-muted-on-dark)}

/* footer */
/* Fase 24 (C-12): footer mengikuti band footer yang di-deal (LY-C1) —
   footer gelap -> chrome gelap, footer terang ("parchment footer") ->
   chrome terang. */
footer{background:${footerDark ? 'var(--c-dark)' : 'var(--c-bg)'};color:${ftrOn};padding:56px 0 32px}
footer .cols{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:32px}
footer h3{font-size:16px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:${ftrOn};margin-bottom:12px}
footer p,footer li{font-size:16px;color:${ftrOn}}
footer ul{list-style:none;margin:0;padding:0}
footer li{margin-bottom:6px}
footer .credits{margin-top:40px;padding-top:20px;border-top:1px solid var(--c-surface);font-size:13px;color:${ftrOn}}
footer .credits .built-with{margin-top:12px}
footer .credits a{color:${ftrOn};text-decoration:underline}

/* responsive */
@media (max-width:860px){
  nav.main{display:none}
  .steps-grid,.hours-grid,.order-grid,.figures{grid-template-columns:1fr}
  .order-grid.generic{display:flex;flex-direction:column}
  .order-grid.generic .order-aside{order:-1;position:static}
  .figures img{height:220px}
  .process-sticky{grid-template-columns:1fr}
  .process-pin{position:static}
  .process-big{font-size:4.4rem}
}
@media (max-width:640px){
  header.site .wrap{gap:12px}
  header.site .cta{padding:12px 14px;font-size:13px}
  .brand{font-size:18px}
  /* Fase 24 (C-04): padding section mobile 56px DIHAPUS — tidak ada
     nilai padding section mobile yang bereviden (LY-S3 hanya bukti
     desktop); compiler tidak menetapkan angka baru. Sumbu padding
     mobile adalah kekosongan deal yang harus diturunkan. */
  /* Fase 6C: the generic section padding (56px top) is dead space above the
     mobile photo band — the photo must sit directly under the header, or the
     hero CTA falls below the 844px fold (Pilot 1 v1: CTA top 894px). */
  .hero{padding-top:0}
  /* Fase 16: header fixed — hero demo-led butuh clearance 56px di atas
     wrap-nya (mobile section padding 56px tidak berlaku karena aturan
     .hero{padding-top:0} di atas untuk photo band). */
  .hero-framing-demo-led{padding-top:56px}
  /* Fase 22: evidence-strip juga butuh clearance yang sama — hero tanpa
     foto tidak punya photo band di atas, jadi tanpa ini H1 mobile
     tertutup header fixed. */
  .hero-framing-evidence-strip{padding-top:56px}
  /* Fase 18 (v13, ronde 3): framing editorial juga butuh clearance yang
     sama — tanpanya H1 mobile (y=8) tertutup header fixed (57px) dan
     qa-site menemukan 2 MAJOR overlapping text (REAL, terlihat di
     screenshot 390: baris H1 pertama hilang di balik header). Clearance
     +56px menaikkan hero 844 -> 900, jadi foto mobile dipotong 56px
     (204 -> 148) di bawah supaya hero tetap 844 (T01). */
  .hero-framing-editorial-asymmetric{padding-top:56px}
  /* Proof experiment (Pangkas Kalimas, judge ronde 1): full-bleed-photo
     tidak punya aturan clearance di atas — di <=640px .hero{padding-top:0}
     membuat kicker + H1 mulai di y=0, di bawah header fixed. Header di
     <=~500px membungkus jadi 2 baris (112px: wordmark 44 + gap 12 + CTA 52)
     karena label CTA "Booking via WhatsApp" panjang — 56px tidak cukup.
     Fase 24 (C-09): clearance mobile BUKAN lagi angka tetap compiler
     120px — melainkan gap section hero dari deal (LY-S3); untuk Kalimas
     nilainya tetap 120px, tapi kini diturunkan dari deal, bukan dari
     lebar label CTA. Hero tetap 100svh (T01): konten + padding di
     390x844 ≈ 535px < 844px. */
  .hero-framing-full-bleed-photo{padding-top:${heroGap}px}
  /* Foto 148px di <=640px — lihat override SETELAH blok media 860px di
     bawah (aturan 204px di sana lebih akhir di stylesheet, jadi override
     harus sesudahnya untuk menang cascade). */
  /* Fase 18 (v13, ronde 3): evidence hero hanya di desktop — hero mobile
     sudah tepat 844px (T01) dan fakta yang sama ada di heroSub + facts
     row (25 kata, di bawah ambang F25 40 kata). */
  .hero-framing-editorial-asymmetric .hero-evidence{display:none}
  .hero-photo{position:relative;width:100%;height:18vh}
  .hero-badge{bottom:48px}
  .hero-photo::after{background:linear-gradient(180deg,var(--grad-dark-0) 60%,var(--c-dark) 100%)}
  .hero .wrap{padding-top:20px;padding-bottom:20px}
  .hero h1{margin-top:8px}
  .hero-sub{margin-top:6px}
  .hero-facts{margin-top:8px;font-size:16px;gap:8px 16px}
  .hero-cta{margin-top:16px;gap:10px}
  .hero-cta .cta{padding:8px 18px}
  /* Fase 12 scaffolds on mobile: narrative keeps text first (photo band
     below, shorter than desktop); proof-first keeps its compact hero. */
  .scaffold-narrative .hero-photo{height:26vh}
  .scaffold-proof-first .hero .wrap{padding-top:16px;padding-bottom:16px}
  /* Fase 10: the mobile H1 follows the same type scale as desktop
     (type.scale.h1 — Open Props fluid-3 in v5), not a second hardcoded
     clamp. At 390px fluid-3 computes to 35.1px, the same value the old
     clamp(34px,9vw,52px) produced there; the difference shows at
     600–640px, where the scale — not the breakpoint — decides. */
  .hero h1{font-size:${h1Size}}
  footer .cols{grid-template-columns:1fr}
  form.booking{padding:20px}
}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
}
`
    + (contract.hero?.handoff?.kind === 'marquee' ? `/* marquee handoff band (Arunika): signal band under the hero, items looped x2 */
.marquee{background:var(--c-signal);color:var(--c-on-signal);overflow:hidden;padding:0}
.marquee-track{display:flex;gap:32px;width:max-content;padding:10px 0;white-space:nowrap;font-weight:800;font-size:15px;text-transform:uppercase;letter-spacing:${labelLsCss}em;animation:marquee 32s linear infinite}
.marquee:hover .marquee-track{animation-play-state:paused}
@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.marquee-track{animation:none}}

` : '')
    + (framing === 'monument-wordmark' ? `/* Monument wordmark (Pangkas Senja): the visible H1 is the giant outline
   wordmark; the text H1 is visually hidden. Size from type.scale.display. */
.hero-wordmark{width:100vw;margin:12px 0 0 calc(-50vw + 50%);text-align:center;font-size:${displaySize};font-weight:${displayWeight};line-height:1.36;letter-spacing:.01em;color:var(--wordmark-stroke);-webkit-text-fill-color:var(--wordmark-fill);-webkit-text-stroke:2.5px var(--wordmark-stroke);will-change:transform}
` : '')
    + cssFase14(heroGap)
    + layoutSpacingCss(contract, layout)
    + layoutCss(contract, layout)
    + hoverGateCss()
    + dealSlotsCss(contract, slots);
  // Fase 16 (U1/X21): grid sweep atas seluruh CSS hasil build.
  return roundSpacingToGrid(css);
}



/**
 * Fase 14 (C-02): stylesheet per scaffold. Each scaffold declares its own
 * container width and hero geometry; the base carries none of it.
 * Monument keeps the historic values (wrap 1120px, hero photo 42% right
 * with the dark gradient); proof-first is the compact hero (30% photo);
 * narrative is the text-led hero (photo band below).
 * The marquee band is NOT here — it travels with the marquee handoff
 * (cssFor emits it only when handoff.kind is 'marquee').
 * Fase 24 (C-02/C-03): ritme dasar section 72px/88px DIHAPUS — ritme
 * section HANYA dari layoutSpacingCss (sectionGapsPx deal, tangga LY-S3);
 * blok band gelap `nth-of-type(odd)` DIHAPUS — band HANYA dari layoutCss
 * (deal.layout.composition, LY-C1). Tanpa layout deal tidak ada build
 * sama sekali (layoutDeal throw, C-14), jadi tidak ada lagi jalur yang
 * memakai nilai-nilai ini sebagai fallback.
 * (C-01 — geometri scaffold monument wrap 1120px / foto hero 42% —
 * bukan item Fase 2 area compiler ini; wrap selalu di-override layoutCss
 * bila layout ada, dan hero 42% adalah geometri scaffold monument.)
 */
function cssScaffold(scaffold, v) {
  const wrap = `.wrap{max-width:1120px;margin:0 auto;padding:0 max(${v.gutter}px, env(safe-area-inset-right)) 0 max(${v.gutter}px, env(safe-area-inset-left))}\n`;
  const grad90 = `background:linear-gradient(90deg,var(--c-dark) 0%,var(--grad-dark-55) 22%,var(--grad-dark-0) 55%)`;
  const grad180 = `background:linear-gradient(180deg,var(--grad-dark-0) 55%,var(--c-dark) 100%)`;
  const cap = `.hero-photo figcaption{position:absolute;right:12px;bottom:12px;z-index:2;background:var(--c-dark);color:var(--c-on-dark);font-size:12px;font-weight:700;letter-spacing:.02em;padding:6px 10px;border-radius:999px;max-width:calc(100% - 24px);text-align:right}`;
  const badge = `.hero-badge{position:absolute;left:12px;bottom:12px;z-index:2;background:var(--c-dark);color:var(--c-on-dark);font-size:13px;font-weight:800;padding:8px 12px;border-radius:999px;max-width:calc(100% - 24px)}`;
  if (scaffold === 'proof-first') {
    return wrap + `
.scaffold-proof-first .hero-photo{position:absolute;top:0;right:0;bottom:0;width:30%;margin:0;overflow:hidden}
.scaffold-proof-first .hero-photo img{width:100%;height:100%;object-fit:cover;object-position:center 30%}
.scaffold-proof-first .hero-photo::after{content:"";position:absolute;inset:0;${grad90}}
.scaffold-proof-first ${cap}
.scaffold-proof-first ${badge}
.scaffold-proof-first .hero .wrap{position:relative;z-index:2;padding-top:28px;padding-bottom:32px}
.scaffold-proof-first .hero h1{font-size:clamp(1.75rem,7vw,2.75rem);max-width:20ch}
.scaffold-proof-first .proof-strip{padding-top:40px;padding-bottom:40px}
.scaffold-proof-first .proof-strip .proof-stat .stat{font-size:clamp(32px,4.5vw,44px)}
`;
  }
  if (scaffold === 'editorial-ledger') {
    // Fase 14 (v9): full-bleed alternating fields, ledger sections, varied
    // heads. The wrap is fluid/wide (1240px), not the uniform 1120px.
    // Fase 24 (C-02): the dark/paper alternation NO LONGER lives here —
    // the nth-of-type block is DELETED; band comes only from layoutCss
    // (deal.layout.composition). The hero has no photo rules — demo-led
    // uses an iframe frame.
    return `.wrap{max-width:1240px;margin:0 auto;padding:0 max(${v.gutter}px, env(safe-area-inset-right)) 0 max(${v.gutter}px, env(safe-area-inset-left))}\n` + `
.scaffold-editorial-ledger .hero{background:var(--c-dark);color:var(--c-on-dark)}
.scaffold-editorial-ledger .hero h1{font-size:clamp(2.5rem,8vw,3.5rem);max-width:24ch}
.scaffold-editorial-ledger .hero .wrap{padding-top:0;padding-bottom:32px}
.scaffold-editorial-ledger .section-head h2{font-size:clamp(1.75rem,4vw,2.5rem)}
`;
  }
  if (scaffold === 'narrative') {
    return wrap + `
.scaffold-narrative .hero{display:flex;flex-direction:column}
.scaffold-narrative .hero .wrap{order:1;position:relative;z-index:2;padding-top:40px;padding-bottom:32px}
.scaffold-narrative .hero h1{max-width:24ch}
.scaffold-narrative .hero-sub{max-width:68ch}
.scaffold-narrative .hero-photo{position:relative;width:100%;height:38vh;order:2;margin:0;overflow:hidden}
.scaffold-narrative .hero-photo img{width:100%;height:100%;object-fit:cover;object-position:center 30%}
.scaffold-narrative .hero-photo::after{content:"";position:absolute;inset:0;${grad180}}
.scaffold-narrative ${cap}
.scaffold-narrative ${badge}
`;
  }
  // monument
  return wrap + `
.hero-photo{position:absolute;top:0;right:0;bottom:0;width:42%;margin:0;overflow:hidden}
.hero-photo img{width:100%;height:100%;object-fit:cover;object-position:center 30%}
.hero-photo::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--c-dark) 0%,var(--grad-dark-55) 22%,var(--grad-dark-0) 55%)}
.hero-photo figcaption{position:absolute;right:12px;bottom:12px;z-index:2;background:var(--c-dark);color:var(--c-on-dark);font-size:12px;font-weight:700;letter-spacing:.02em;padding:6px 10px;border-radius:999px;max-width:calc(100% - 24px);text-align:right}
.hero-badge{position:absolute;left:12px;bottom:12px;z-index:2;background:var(--c-dark);color:var(--c-on-dark);font-size:13px;font-weight:800;padding:8px 12px;border-radius:999px;max-width:calc(100% - 24px)}
.hero .wrap{position:relative;z-index:2;padding-top:40px;padding-bottom:48px}`;
}

// ------------------------------------------------------------------ JS ---

/** Booking + open/closed pill script, parameterised by the content pack.
 * Fase 14 (C-09/C-20): the Roda Pagi legacy path (service select +
 * drop-off date, cutoff 10.00, "Dikerjakan… / Drop-off di…") is DELETED.
 * The only form script is step-driven: it reads contract.form.steps[]
 * ({label, kind, options?}) — kinds: service, person, date, time, text,
 * choice. No step is invented: a form section without declared steps
 * fails the build in renderForm, and this script emits only the status
 * pill when there is no form to drive. */
function bookingScript(content, contract) {
  // Fase 24 (C-06): jam buka WAJIB dideklarasikan di content pack
  // (content.hours: openHour + closeHour + closedDayIndex) — tidak ada
  // lagi default tutup Minggu / 08.00–17.00 / "buka Senin 08.00" dari
  // Roda. Bila jam tidak dideklarasikan, build GAGAL (fail-closed).
  // Pengecualian: pillText literal membebaskan pill dari jam, dan jam
  // juga tidak dibutuhkan bila halaman tidak punya section form
  // (validasi tanggal butuh closedDayIndex). Timezone tetap default
  // 'Asia/Jakarta' bila tidak dideklarasikan — itu locale deployment,
  // bukan nilai Roda (semua content pack mendeklarasikannya).
  const hours = content.hours ?? null;
  const pillText = typeof hours?.pillText === 'string' && hours.pillText.length > 0 ? hours.pillText : null;
  const hasFormSection = (contract.sections ?? []).some((s) => s.layoutPattern === 'form');
  const hoursNeeded = !pillText || hasFormSection;
  if (hoursNeeded) {
    const fail = (m) => { throw new Error(`ades: content.hours tidak lengkap — ${m}. Jam buka wajib dideklarasikan di content pack (openHour + closeHour + closedDayIndex); tanpa itu build gagal, bukan default 08.00–17.00 / tutup Minggu (Fase 24 C-06, fail-closed).`); };
    if (!hours || typeof hours !== 'object') fail('content.hours hilang');
    if (!Number.isInteger(hours.openHour) || hours.openHour < 0 || hours.openHour > 23) fail(`openHour harus bilangan bulat 0..23 (dapat ${JSON.stringify(hours.openHour)})`);
    if (!Number.isInteger(hours.closeHour) || hours.closeHour < 1 || hours.closeHour > 24) fail(`closeHour harus bilangan bulat 1..24 (dapat ${JSON.stringify(hours.closeHour)})`);
    if (!Number.isInteger(hours.closedDayIndex) || hours.closedDayIndex < -1 || hours.closedDayIndex > 6) fail(`closedDayIndex harus bilangan bulat -1..6 (-1 = tidak ada hari tutup; 0 = Minggu) (dapat ${JSON.stringify(hours.closedDayIndex)})`);
  }
  const closedDayIndex = hours?.closedDayIndex ?? -1;
  const openHour = hours?.openHour ?? 0;
  const closeHour = hours?.closeHour ?? 24;
  const timezone = content.timezone ?? 'Asia/Jakarta';
  // Nama hari Indonesia (JS getDay: 0 = Minggu) — dipakai teks pill +
  // pesan validasi tanggal; tidak ada lagi "Senin"/"Minggu" hardcode.
  const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const closedDayName = (hours?.rows ?? []).find((r) => r.closed)?.day ?? (closedDayIndex >= 0 ? ID_DAYS[closedDayIndex] : null);
  // Hari buka kembali = sehari sesudah hari tutup; cabang "kemarin
  // tutup" (mis. Sabtu bila tutup Minggu) memakai sehari SEBELUM tutup.
  const reopenDayName = closedDayIndex >= 0 ? ID_DAYS[(closedDayIndex + 1) % 7] : null;
  const dayBeforeClosedShort = closedDayIndex >= 0 ? EN_DAYS[(closedDayIndex + 6) % 7] : null;
  const openHH = String(openHour).padStart(2, '0');
  // closedDayIndex -1: no closed day at all. openHour 0 with closeHour >= 24
  // is a 24-hour service.
  const neverClosed = closedDayIndex === -1;
  const alwaysOpen = neverClosed && openHour === 0 && closeHour >= 24;
  const closedCheck = neverClosed ? 'false' : `n.day === "${EN_DAYS[closedDayIndex]}"`;
  const pillBlock = pillText ? `
  // ---- status pill: literal text from the content pack (no hours) ----
  var pill = document.getElementById("statusPill");
  if (pill) pill.textContent = ${JSON.stringify(pillText)};
` : `
  // ---- open/closed pill (${timezone}) ----
  var pill = document.getElementById("statusPill");
  function nowLocal(){
    var parts = new Intl.DateTimeFormat("en-GB", { timeZone: ${JSON.stringify(timezone)}, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var o = {};
    parts.forEach(function(p){ o[p.type] = p.value; });
    return { day: o.weekday, hour: parseInt(o.hour, 10) };
  }
  function setPill(){
    if (!pill) return;
    var n = nowLocal();
    var text;
    if (${alwaysOpen}) text = "Buka sekarang";
    else if (${closedCheck}) text = "Tutup hari ini — buka ${reopenDayName} ${openHH}.00";
    else if (n.hour < ${openHour}) text = "Buka ${openHH}.00 hari ini";
    else if (n.hour < ${closeHour}) text = "Buka sekarang — tutup ${closeHour}.00";
    else if (n.day === "${dayBeforeClosedShort}" && ${closedDayIndex} !== -1) text = "Tutup — buka ${reopenDayName} ${openHH}.00";
    else if (${closedDayIndex} === -1) text = "Tutup — buka besok ${openHH}.00";
    else text = "Tutup — buka besok ${openHH}.00";
    pill.textContent = text;
  }
  setPill();
`;
  const steps = Array.isArray(contract.form?.steps) ? contract.form.steps : null;
  const booking = content.booking ?? null;
  // No declared form steps: only the status pill runs (a page without a
  // form section has nothing else to drive; a form section without steps
  // already failed the build in renderForm).
  if (!steps) {
    return `<script>
(function(){
  "use strict";
${pillBlock}})();
</script>`;
  }
  const services = (content.services?.flat ?? []).map((it) => ({
    name: it.name,
    price: Number(String(it.price ?? '').replace(/[^0-9]/g, '')) || 0,
    durationMin: Number(it.durationMin) || 0,
  }));
  const waNumber = typeof booking?.waNumber === 'string' ? booking.waNumber.replace(/[^0-9]/g, '') : '';
  const sameDayCutoff = typeof booking?.sameDayCutoff === 'string' ? booking.sameDayCutoff : null;
  const cutoffHour = sameDayCutoff ? Number(String(sameDayCutoff).split('.')[0]) : null;
  const defaultDateToday = booking?.defaultDateToday === true;
  const businessName = content.business?.name ?? '';
  const demoNote = booking?.demoNote ?? '';
  const summaryNote = booking?.summaryNote ?? '';
  const stepsJson = JSON.stringify(steps.map((s, i) => ({ i, label: s.label ?? `Langkah ${i + 1}`, kind: s.kind })));
  const dateStepIdx = steps.findIndex((s) => s.kind === 'date');
  return `<script>
(function(){
  "use strict";
  var fmtIDR = new Intl.NumberFormat("id-ID");
  function rp(n){ return "Rp" + fmtIDR.format(n); }
  function fmtDate(d){
    return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  }
  var SERVICES = ${JSON.stringify(services)};
  var STEPS = ${stepsJson};
${pillBlock}
  // ---- step-driven form (Fase 14 C-20): every field, summary row and
  // validation message follows contract.form.steps — no hardcoded
  // "Pilih Barber", no "x dari 5" meter. ----
  var form = document.getElementById("bookingForm");
  if (!form) return;
  var errorPanel = document.getElementById("errorPanel");
  var errorList = document.getElementById("errorList");
  var confirmPanel = document.getElementById("konfirmasi");
  var confirmText = document.getElementById("confirmText");
  var meterFill = document.getElementById("meter-fill");
  var meterLabel = document.getElementById("meter-label");

  function stepValue(i){
    var st = STEPS[i];
    if (st.kind === 'service' || st.kind === 'person' || st.kind === 'time' || st.kind === 'choice') {
      var r = form.querySelector('input[name="step-' + i + '"]:checked');
      return r ? r.value : "";
    }
    var el = document.getElementById("step-" + i);
    return el ? (el.value || "").trim() : "";
  }
  function serviceData(){
    var i = STEPS.findIndex(function (s) { return s.kind === 'service'; });
    if (i < 0) return { name: "", price: 0, durationMin: 0 };
    var v = stepValue(i);
    for (var k = 0; k < SERVICES.length; k++) if (SERVICES[k].name === v) return SERVICES[k];
    return { name: "", price: 0, durationMin: 0 };
  }
  function nextWorkingDay(from){
    var d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    do { d.setDate(d.getDate() + 1); } while (d.getDay() === ${closedDayIndex});
    return d;
  }
  function updateSummary(){
    var filled = 0;
    STEPS.forEach(function (st, i) {
      var v = stepValue(i);
      if (v) filled += 1;
      var cell = document.getElementById("sum-step-" + i);
      if (cell) {
        if (st.kind === 'date' && v) {
          var d = new Date(v + "T12:00:00");
          cell.textContent = isNaN(d.getTime()) ? v : fmtDate(d);
        } else cell.textContent = v || "—";
      }
    });
    var svc = serviceData();
    var total = document.getElementById("sum-total");
    if (total) total.textContent = rp(svc.price);
    if (meterFill) {
      meterFill.style.transform = "scaleX(" + (filled / STEPS.length) + ")";
      meterFill.classList.toggle("full", filled === STEPS.length);
    }
    if (meterLabel) {
      if (filled === STEPS.length) meterLabel.textContent = "Semua data lengkap — tinggal tekan kirim.";
      else meterLabel.textContent = filled + " dari " + STEPS.length + " data terisi.";
    }
  }
  form.addEventListener("change", updateSummary);
  form.addEventListener("input", updateSummary);
  // Pick links (service / person cards): check the matching radio in the
  // step of that kind and refresh the summary. No preventDefault — the
  // anchor still navigates to the form.
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("a[data-pick-service], a[data-pick-barber]") : null;
    if (!t) return;
    var svc = t.getAttribute("data-pick-service");
    var per = t.getAttribute("data-pick-barber");
    var si = STEPS.findIndex(function (s) { return s.kind === 'service'; });
    var pi = STEPS.findIndex(function (s) { return s.kind === 'person'; });
    if (svc && si >= 0) { var r = form.querySelector('input[name="step-' + si + '"][value="' + svc + '"]'); if (r) r.checked = true; }
    if (per && pi >= 0) { var r2 = form.querySelector('input[name="step-' + pi + '"][value="' + per + '"]'); if (r2) r2.checked = true; }
    updateSummary();
  });
  ${defaultDateToday && dateStepIdx >= 0 ? `  var today = new Date();
  var iso = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  var tanggalEl = document.getElementById("step-${dateStepIdx}");
  if (tanggalEl) { tanggalEl.min = iso; if (!tanggalEl.value) tanggalEl.value = iso; }
` : ''}  updateSummary();

  function showErrors(msgs){
    errorList.innerHTML = "";
    msgs.forEach(function(m){
      var li = document.createElement("li");
      li.textContent = m;
      errorList.appendChild(li);
    });
    confirmPanel.hidden = true;
    errorPanel.hidden = false;
    errorPanel.focus();
  }
  form.addEventListener("submit", function(ev){
    ev.preventDefault();
    var msgs = [];
    STEPS.forEach(function (st, i) {
      if (!stepValue(i)) msgs.push(st.label + " belum diisi.");
    });
    var dateVal = ${dateStepIdx} >= 0 ? stepValue(${dateStepIdx}) : "";
    var dateObj = null;
    if (dateVal) {
      dateObj = new Date(dateVal + "T12:00:00");
      if (isNaN(dateObj.getTime())) {
        msgs.push("Tanggal tidak valid.");
      } else if (dateObj.getDay() === ${closedDayIndex}) {
        msgs.push("Kami tutup hari ${escapeHtml(closedDayName)} — pilih hari lain.");
      }
    }
    if (msgs.length) { showErrors(msgs); return; }
    var today = new Date();
    var todayStr = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    var jakartaHour = (typeof nowLocal === "function") ? nowLocal().hour : -1;
    var note = "";
    if (dateVal === todayStr && ${cutoffHour === null ? 'false' : `jakartaHour >= ${cutoffHour}`}) {
      note = "Dijadwalkan " + fmtDate(nextWorkingDay(today)) + " (hari kerja berikutnya).";
    } else if (dateVal === todayStr) {
      note = "Dijadwalkan hari ini.";
    } else if (dateVal) {
      note = "Dijadwalkan pada tanggal tersebut.";
    }
    var detail = STEPS.map(function (st, i) {
      var v = stepValue(i);
      if (st.kind === 'date' && v && dateObj) v = fmtDate(dateObj);
      return st.label + ": " + v;
    }).join("\\n");
    var svc = serviceData();
    ${waNumber ? `    var lines = [
      "Halo ${escapeHtml(businessName)}, saya mau booking.",
      "",
      detail,
      "",
      "Ditunggu konfirmasinya. Terima kasih."
    ];
    var url = "https://wa.me/${waNumber}?text=" + encodeURIComponent(lines.join("\\n"));
    var btn = form.querySelector("button[type=submit]");
    if (btn) {
      btn.classList.add("success");
      btn.textContent = "Booking Siap — Membuka WhatsApp…";
    }
    window.open(url, "_blank");
    var confirmTitle = document.getElementById("confirmTitle");
    if (confirmTitle) confirmTitle.textContent = "Booking siap — buka WhatsApp";
    confirmText.textContent = detail.split("\\n").join(" | ") + (svc.price ? " — total " + rp(svc.price) : "") + (note ? " " + note : "");
    errorPanel.hidden = true;
    confirmPanel.hidden = false;
    confirmPanel.focus();
` : `    confirmText.textContent = detail.split("\\n").join(" | ") + (svc.price ? " — total " + rp(svc.price) : "") + (note ? " " + note : "") + " ${escapeHtml(summaryNote)}";
    errorPanel.hidden = true;
    confirmPanel.hidden = false;
    confirmPanel.focus();
`}  });
})();
</script>`;
}

/** GSAP motion layer, parameterised by motion.* (only when library is gsap).
 * The <script src> tags come from TWO sources, unioned and de-duplicated:
 * (a) the contract's own motion.files, emitted verbatim as before — local
 * vendor files (Roda Pagi, Senja) or CDN URLs declared in
 * external.dependencies (Arunika); (b) Fase 7A: the vendor tags the
 * compiler derived from the registry (`vendorTags` from
 * collectRequiredResources) — so a contract that needs GSAP but never
 * hand-declared motion.files still loads it. A CDN entry with a local-file
 * fallback gets an onerror handler that loads the vendored copy; the inline
 * script below guards on window.gsap, so content stays visible if both fail.
 * A derived tag is only ever emitted for a vendor file that EXISTS in the
 * repo (collectRequiredResources checks) — never for a missing file. */
function motionScript(contract, vendorTags = []) {
  const m = contract.motion ?? {};
  if (m.library !== 'gsap') return '';
  // Fase 15C: default kanon dari motion-policy.json (550ms), bukan 900ms.
  // Kontrak boleh mendeklarasikan heroLoadInMs sendiri; M15 (qa-motion)
  // gagal bila nilainya bukan kanon — ketiganya (kontrak/kanon/build)
  // harus sama.
  const loadInMs = m.heroLoadInMs ?? MOTION_POLICY.gsapTokens.heroLoadInMs;
  const rv = MOTION_POLICY.gsapTokens.reveal;
  // Fase 14 (C-12): the hero intro is declared per contract
  // (motion.heroIntro: { selector, y?, opacity?, duration?, stagger?, ease? }).
  // Without a declaration there is NO hero load-in animation.
  // Fase 24 (C-17): selector WAJIB dideklarasikan — tidak ada lagi
  // default Roda ('.hero .kicker, .hero h1, .hero-time, ...'); kelas
  // .hero-time sendiri DIHAPUS (numeral waktu hero). heroIntro tanpa
  // selector membuat build GAGAL.
  const heroIntro = m.heroIntro ?? null;
  if (heroIntro && typeof heroIntro.selector !== 'string') {
    throw new Error('ades: motion.heroIntro dideklarasikan tanpa motion.heroIntro.selector — selector wajib dideklarasikan, tidak ada default (Fase 24 C-17, fail-closed).');
  }
  const parallaxPct = m.parallaxPct ?? 0;
  const oversizePct = m.parallaxOversizePct ?? 0;
  const duration = MOTION_POLICY.gsapTokens.heroLoadInMs / 1000;
  const stagger = Math.max(0.02, ((loadInMs / 1000 - duration) / 5));
  const deps = (contract.external?.dependencies ?? []);
  const seen = new Set();
  const ordered = [...(m.files ?? []), ...((vendorTags ?? []).map((t) => t.url))]
    .filter((f) => typeof f === 'string' && f.length > 0 && !seen.has(f) && seen.add(f));
  const files = ordered.map((f) => {
    const dep = deps.find((d) => d?.url === f);
    const fb = dep?.fallback;
    const fallback = (fb?.kind === 'local-file' && typeof fb.localPath === 'string')
      ? ` onerror="var s=document.createElement('script');s.src='${escapeAttr(fb.localPath)}';document.head.appendChild(s)"`
      : '';
    return `  <script src="${escapeAttr(f)}"${fallback}><\/script>`;
  }).join('\n');
  const parallaxBlock = parallaxPct > 0 ? `
  /* Hero photo: pre-scaled so the scroll parallax never exposes an edge.
     No settle zoom (Fase 4A): the photo's rendered box is measured against
     the v2.4 photo-dominance cap (< 0.5 of the hero), so the scale stays at
     the oversize value — a settle from oversize+7% pushed the rendered
     photo to 0.74 of the hero at 48% width despite the 48% figure. */
  gsap.set('.hero-photo img', { scale: ${(1 + oversizePct / 100).toFixed(2)} });
  /* Parallax is centred (-${parallaxPct / 2}% to +${parallaxPct / 2}%): the oversize leaves margin on
     each side, so neither extreme exposes the figure's edge. */
  gsap.fromTo('.hero-photo img', { yPercent: ${-parallaxPct / 2} }, { yPercent: ${parallaxPct / 2}, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });` : '';
  return `${files}
<script>
/* Motion layer (GSAP + ScrollTrigger). Guards, in order: (1) prefers-reduced-motion → no motion at all, content stays as
   authored; (2) GSAP failed to load → no motion, content stays visible. Nothing is
   ever hidden in CSS — reveals only hide via JS, so no-JS means fully visible. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

${heroIntro ? `
  /* Hero load-in (declared: motion.heroIntro). */
  gsap.from(${JSON.stringify(heroIntro.selector)},
    { y: ${heroIntro.y ?? 18}, opacity: ${heroIntro.opacity ?? 0}, duration: ${heroIntro.duration ?? duration}, stagger: ${typeof heroIntro.stagger === 'number' ? heroIntro.stagger.toFixed(2) : stagger.toFixed(2)}, ease: '${heroIntro.ease ?? MOTION_POLICY.gsapTokens.heroLoadInEase}', clearProps: 'all' });` : `
  /* Fase 14 (C-12): motion.heroIntro tidak dideklarasikan — tidak ada animasi load-in hero. */`}
${parallaxBlock}

  /* Scroll reveals: one per section element, once, then the inline styles are cleared
     so the final state is exactly the authored CSS. */
  // Fase 15C: nilai reveal dari motion-policy.json (kanon gsapTokens.reveal).
  gsap.utils.toArray('.reveal').forEach(function (el) {
    gsap.from(el, { y: ${rv.y}, opacity: 0, duration: ${rv.durationMs / 1000}, ease: '${rv.ease}', clearProps: 'all',
      scrollTrigger: { trigger: el, start: '${rv.start}', once: ${rv.once} } });
  });
})();
</script>`;
}

/**
 * Hero pattern script (Fase 6B): the annotation eye-toggle and the
 * monument-wordmark pin-scale.
 * Pin: when the contract declares a pinned-hero-chapter motion pattern and
 * GSAP + ScrollTrigger loaded, the wordmark pins exactly like the Senja
 * source — trigger '.hero', start 'top top', end '+=60%', pin, scrub,
 * scale 1.0 -> 0.3, desktop only (min-width 1021px). Without GSAP the
 * vanilla scroll listener below approximates the same scale; reduced
 * motion disables both. The eye-toggle is plain JS in either case.
 */
function heroScript(contract, content) {
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  const hasAnno = patterns.includes('annotated-hero-photo') && Array.isArray(content.heroAnnotations?.dots) && content.heroAnnotations.dots.length > 0;
  // Fase 14 (C-11): the wordmark is a hero framing, not a pattern flag.
  const hasWordmark = contract.hero?.framing === 'monument-wordmark';
  // Pin parameters come from the contract (hero.wordmark.pinScale/pinEnd/
  // minWidthPx); the Senja values below are only the fallbacks.
  const wm = contract.hero?.wordmark ?? {};
  const wmPinScale = typeof wm.pinScale === 'number' ? wm.pinScale : 0.3;
  const wmPinEnd = typeof wm.pinEnd === 'string' ? wm.pinEnd : '+=60%';
  const wmMinWidth = typeof wm.minWidthPx === 'number' ? wm.minWidthPx : 1021;
  const hasPin = (contract.motion?.patterns ?? []).some((p) => /pin/.test(p.pattern ?? ''));
  if (!hasAnno && !hasWordmark) return '';
  return `<script>
(function () {
  "use strict";
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
${hasAnno ? `  var btn = document.getElementById("anno-toggle");
  var anno = document.getElementById("hero-anno");
  if (btn && anno) {
    btn.addEventListener("click", function () {
      var on = btn.getAttribute("aria-pressed") === "true";
      btn.setAttribute("aria-pressed", String(!on));
      anno.hidden = on;
    });
  }
` : ''}${hasWordmark ? `  var wm = document.querySelector(".hero-wordmark");
  if (wm && !reduced) {
    // Fase 12 fix: the pin branch used to be EMITTED for every wordmark
    // hero and ran whenever the viewport was desktop-wide, even when the
    // contract declared NO pin motion pattern (hasPin false only removed
    // the gsap guard, not the pin itself) — so a wordmark hero silently
    // pinned + grew a ~60%-of-hero pin-spacer that no motion budget
    // counted (Pilot 1 v7 pre-fix: proof strip pushed from y≈839 to
    // y≈1338). The pin code is now emitted ONLY when the contract
    // declares a pin motion pattern, exactly as this function's comment
    // always said; without it only the vanilla scroll listener ships,
    // scaling + fading the wordmark with no pin and no spacer. Senja
    // declares pinned-hero-chapter, so its pin is unchanged.
${hasPin ? `    if (window.gsap && window.ScrollTrigger && window.matchMedia('(min-width: ${wmMinWidth}px)').matches) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.to(wm, { scale: ${wmPinScale}, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: '${wmPinEnd}', pin: true, pinType: 'transform', scrub: true, anticipatePin: 1, invalidateOnRefresh: true } });
    } else {` : ''}      var hero = wm.closest(".hero");
      var ticking = false;
      var update = function () {
        ticking = false;
        var r = hero.getBoundingClientRect();
        var progress = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
        wm.style.transform = "scale(" + (1 - ${(1 - wmPinScale).toFixed(2)} * progress).toFixed(3) + ")";
        wm.style.opacity = String(1 - 0.4 * progress);
      };
      var onScroll = function () {
        if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      update();
${hasPin ? '    }' : ''}  }
` : ''}})();
</script>`;
}

/**
 * Lenis smooth scroll (Fase 6B, Senja): only when motion.lenis.enabled.
 * Mirrors the source policy — OFF on touch and under reduced motion —
 * and drives ScrollTrigger from the Lenis scroll event with the gsap
 * ticker, exactly like the source's integration. No-ops when the Lenis
 * file failed to load. Anchor links scroll through Lenis, except the
 * skip link, which keeps native focus behaviour.
 */
function lenisScript(contract) {
  const lenis = contract.motion?.lenis;
  if (!lenis || lenis.enabled !== true) return '';
  return `<script>
(function () {
  "use strict";
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.Lenis) return;
  var isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (isTouch) return;
  var lenis = new Lenis({ autoRaf: false });
  window.__lenis = lenis;
  if (window.ScrollTrigger) {
    lenis.on('scroll', ScrollTrigger.update);
    if (window.gsap) {
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    if (a.getAttribute('href') === '#utama') return;
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length > 1) { var t = document.querySelector(id); if (t) { e.preventDefault(); lenis.scrollTo(t); } }
    });
  });
})();
</script>`;
}

/**
 * External dependencies as resource tags (Fase 6B, Arunika): a declared
 * font/css dependency becomes a <link>, a js dependency is already
 * emitted by motionScript via motion.files. The URL is emitted RAW —
 * the repo validator matches the declared URL verbatim, and an &amp;
 * would not match. Every emitted URL must be declared (the validator
 * fails undeclared externals), so nothing is emitted for undeclared URLs.
 */
function externalDepsHead(contract) {
  const deps = (contract.external?.dependencies ?? []).filter((d) =>
    (d?.kind === 'font' || d?.kind === 'css' || d?.kind === 'preconnect' || d?.kind === 'font-file') && typeof d?.url === 'string' && d.url.length > 0);
  if (deps.length === 0) return '';
  // Fase 15C (merge, WDG PERF-05): kind 'preconnect' dideklarasikan di
  // kontrak seperti dependensi lain (url + fallback degrades-gracefully)
  // dan di-emit sebagai <link rel="preconnect"> — BUKAN stylesheet.
  // Validator repo menuntut setiap URL eksternal di halaman dideklarasikan,
  // jadi origin preconnect harus masuk external.dependencies; sebaliknya
  // preconnect akan gagal gate "external URL is declared".
  // Fase 16 (PERF-06/M14): kind 'font-file' di-emit sebagai <link
  // rel="preload" as="font" type="font/woff2" crossorigin> — file woff2
  // latin yang diambil dari URL CSS Google Fonts yang sama.
  return deps.map((d) => d?.kind === 'preconnect'
    ? `<link rel="preconnect" href="${d.url}"${d?.crossorigin === true ? ' crossorigin' : ''}>`
    : d?.kind === 'font-file'
      ? `<link rel="preload" as="font" type="font/woff2" crossorigin href="${d.url}">`
      : `<link rel="stylesheet" href="${d.url}">`).join('\n');
}

/** <link> tags for vendored CSS artifacts (Fase 10: kind 'css' in
 * collectRequiredResources — currently only PhotoSwipe's stylesheet).
 * Emitted in <head> after the external font <link>, before the inline
 * <style>, so vendor CSS loads first and the compiler's own rules win. */
function cssVendorLinks(requiredResult) {
  const tags = (requiredResult?.cssTags ?? []).filter((t) => typeof t?.url === 'string' && t.url.length > 0);
  if (tags.length === 0) return '';
  return tags.map((t) => `<link rel="stylesheet" href="${escapeAttr(t.url)}">`).join('\n');
}

/**
 * Sticky scrollytelling process (Fase 6B, Arunika): an IntersectionObserver
 * swaps the pinned big number and fills the rail as each step scrolls
 * through the middle band. No GSAP dependency; the number swap is content,
 * so it runs under reduced motion too (only the rail transition is CSS).
 */
function processScript(contract) {
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  if (!patterns.includes('sticky-scrollytelling-process')) return '';
  return `<script>
(function () {
  "use strict";
  var wrap = document.querySelector(".process-sticky");
  if (!wrap || !("IntersectionObserver" in window)) return;
  var big = wrap.querySelector(".process-big");
  var fill = wrap.querySelector(".process-fill");
  var steps = Array.prototype.slice.call(wrap.querySelectorAll(".pstep"));
  if (!big || steps.length === 0) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var i = steps.indexOf(e.target);
      big.textContent = String(i + 1).padStart(2, "0");
      steps.forEach(function (s, j) { s.classList.toggle("active", j === i); });
      if (fill) fill.style.height = (((i + 1) / steps.length) * 100).toFixed(1) + "%";
    });
  }, { rootMargin: "-40% 0px -40% 0px" });
  steps.forEach(function (s) { io.observe(s); });
})();
</script>`;
}

/**
 * threejs-signature-scene (Fase 8): the compiler's first WebGL renderer.
 * Adapted from the measured v2.5 fixture (test/fixtures/v25-motion-demo):
 * one TorusKnot, two lights, slow rotation, dynamic import() of the
 * vendored three.module.js (ESM-only since r160 — no UMD global exists),
 * with a real static <img> underneath as the fallback. Every failure path
 * shows the fallback instead of a blank stage: reduced motion, WebGL
 * disabled, or module import failed (e.g. opened from file:// — ES modules
 * need HTTP). Exposes window.__ades3d = { ready, angle, reason } so QA can
 * measure the live scene instead of trusting the markup. The canvas carries
 * data-webgl="threejs" and the fallback data-webgl-fallback, which the v2.5
 * repo validator counts against motion.budget.maxWebGL.
 */
/**
 * Fase 14 (C-14): the 3D scene is declared in the contract
 * (motion.webgl.scene: { geometry, colors, motion }). No scene → NO 3D
 * scene at all (the section renders its head + an honest TODO). The
 * TorusKnot #14213d/#c96f4a default is deleted.
 */
function renderWebglSection(ctx, section) {
  const scene = ctx.contract.motion?.webgl?.scene ?? null;
  if (!scene) {
    ctx.placeholders.push(`3D scene for "${section.name}" not declared (motion.webgl.scene) — no 3D scene emitted (Fase 14 C-14)`);
    return `  <!-- ${section.name.toUpperCase()}: 3D scene not declared -->
  <section class="webgl" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      ${TODO(`3D scene for "${section.name}" — declare motion.webgl.scene { geometry, colors, motion }`)}
    </div>
  </section>`;
  }
  const colors = scene.colors ?? {};
  const bg = hexOr(colors.background, '#111111');
  const mat = hexOr(colors.material, '#888888');
  const accent = hexOr(colors.accent, mat);
  const hex = (h) => String(h).replace('#', '%23');
  const fallbackSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='700'%3E%3Crect width='1200' height='700' fill='" + hex(bg) + "'/%3E%3Cg fill='none' stroke='" + hex(mat) + "' stroke-width='10'%3E%3Ccircle cx='600' cy='350' r='220'/%3E%3Ccircle cx='600' cy='350' r='150'/%3E%3Ccircle cx='600' cy='350' r='80'/%3E%3C/g%3E%3Ccircle cx='600' cy='350' r='26' fill='" + hex(accent) + "'/%3E%3C/svg%3E";
  return `  <!-- ${section.name.toUpperCase()}: threejs-signature-scene -->
  <section class="webgl" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="three-stage">
        <canvas id="three-canvas" data-webgl="threejs" aria-hidden="true"></canvas>
        <img class="three-fallback" id="three-fallback" data-webgl-fallback alt="Adegan 3D statis — fallback bila WebGL tidak jalan" src="${fallbackSvg}">
      </div>
      <p class="three-note" id="three-note">Status 3D: memuat…</p>
    </div>
  </section>`;
}

/** "#RRGGBB" or the fallback when the declared colour is not a hex. */
function hexOr(h, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(String(h ?? '')) ? h : fallback;
}

/** Declared geometry -> THREE constructor call. Numbers are coerced, so a
 * non-numeric declaration can never inject code into the emitted script. */
function webglGeometryJs(g) {
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  switch (g?.type) {
    case 'box':
      return `new THREE.BoxGeometry(${num(g.width, 1.6)}, ${num(g.height, 1.6)}, ${num(g.depth, 1.6)})`;
    case 'sphere':
      return `new THREE.SphereGeometry(${num(g.radius, 1.4)}, ${num(g.widthSegments, 48)}, ${num(g.heightSegments, 32)})`;
    case 'torus':
      return `new THREE.TorusGeometry(${num(g.radius, 1.2)}, ${num(g.tube, 0.4)}, ${num(g.radialSegments, 24)}, ${num(g.tubularSegments, 100)})`;
    case 'torus-knot':
    default:
      return `new THREE.TorusKnotGeometry(${num(g.radius, 1.15)}, ${num(g.tube, 0.38)}, ${num(g.tubularSegments, 220)}, ${num(g.radialSegments, 36)})`;
  }
}

function webglScript(contract) {
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  const scene = contract.motion?.webgl?.scene ?? null;
  if (contract.motion?.webgl?.library !== 'threejs' || !patterns.includes('threejs-signature-scene') || !scene) return '';
  const colors = scene.colors ?? {};
  const motion = scene.motion ?? {};
  const bg = hexOr(colors.background, '#111111').slice(1);
  const mat = hexOr(colors.material, '#888888').slice(1);
  const rotX = typeof motion.rotateX === 'number' ? motion.rotateX : 0.25;
  const rotY = typeof motion.rotateY === 'number' ? motion.rotateY : 0.4;
  const geometryJs = webglGeometryJs(scene.geometry ?? {});
  const geomLabel = scene.geometry?.type ?? 'torus-knot';
  return `<script>
(function () {
  "use strict";
  window.__ades3d = { ready: false, angle: 0, reason: null };
  var canvas = document.getElementById("three-canvas");
  var img = document.getElementById("three-fallback");
  var note = document.getElementById("three-note");
  if (!canvas) return;
  var showFallback = function (reason) {
    window.__ades3d.ready = false; window.__ades3d.reason = reason;
    canvas.style.display = "none"; if (img) img.style.display = "block";
    if (note) note.textContent = "Status 3D: fallback statis — " + reason;
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { showFallback("reduced motion — static fallback image shown"); return; }
  var renderer = null, scene = null, camera = null, knot = null;
  var started = false, stopped = false, visible = false, rafId = 0;
  var earlyProbe = document.createElement("canvas");
  var earlyGl = null;
  try { earlyGl = earlyProbe.getContext("webgl2") || earlyProbe.getContext("webgl"); } catch (e) { earlyGl = null; }
  if (!earlyGl) { stopped = true; showFallback("WebGL tidak tersedia di browser ini — fallback statis"); return; }
  var simTime = 0, lastNow = 0;
  var loop = function (now) {
    rafId = 0;
    if (lastNow) simTime += Math.min(now - lastNow, 50) / 1000;
    lastNow = now;
    knot.rotation.x = simTime * ${rotX}; knot.rotation.y = simTime * ${rotY};
    window.__ades3d.angle = knot.rotation.y;
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  var resume = function () {
    if (!renderer || rafId || !visible) return;
    lastNow = 0;
    rafId = requestAnimationFrame(loop);
  };
  var pause = function () {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  };
  var start = function () {
    if (started || stopped) return;
    started = true;
    var probe = document.createElement("canvas");
    var probeGl = null;
    try { probeGl = probe.getContext("webgl2") || probe.getContext("webgl"); } catch (e) { probeGl = null; }
    if (!probeGl) { stopped = true; showFallback("WebGL tidak tersedia di browser ini — fallback statis"); return; }
    import("./vendor/three.module.js").then(function (THREE) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x${bg});
        camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
        camera.position.set(0, 0, 7);
        scene.add(new THREE.AmbientLight(0xffffff, 0.7));
        var dir = new THREE.DirectionalLight(0xf4ead9, 1.6); dir.position.set(3, 4, 5); scene.add(dir);
        knot = new THREE.Mesh(
          ${geometryJs},
          new THREE.MeshStandardMaterial({ color: 0x${mat}, metalness: 0.35, roughness: 0.4 }));
        scene.add(knot);
        var size = function () {
          var r = canvas.parentElement.getBoundingClientRect();
          renderer.setSize(r.width, r.height, false);
          camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
        };
        window.addEventListener("resize", size); size();
        window.__ades3d.ready = true;
        if (note) note.textContent = "Status 3D: live — Three.js 0.187.0, ${geomLabel} berputar.";
        resume();
      } catch (err) { stopped = true; showFallback("WebGL/Three init failed: " + (err && err.message)); }
    }).catch(function (err) { stopped = true; showFallback("module import failed: " + (err && err.message)); });
  };
  if (!("IntersectionObserver" in window)) { visible = true; start(); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      visible = e.isIntersecting;
      if (visible) { start(); resume(); } else pause();
    });
  }, { rootMargin: "600px 0px" });
  io.observe(canvas.parentElement);
})();
</script>`;
}

/**
 * PhotoSwipe lightbox (Fase 10, pattern photoswipe-lightbox-gallery).
 * Only when the contract declares the pattern: the gallery figures are
 * <a class="pswp-link"> triggers with data-pswp-width/height. The
 * lightbox ESM + core are dynamic-imported from ./vendor/ (kind 'esm'
 * artifacts — never classic <script> tags, like three.module.js). The
 * import is LAZY: it starts only when the gallery scrolls into view
 * (IntersectionObserver), so page load pays nothing for the lightbox
 * and a file:// open never attempts an ESM fetch (ESM over file:// is
 * CORS-blocked and would log a console error on every load; over
 * http(s) — the real deployment — the import resolves long before the
 * visitor can click a figure). No built-in caption: PhotoSwipe v5 ships
 * no caption element, and wiring one from an unverified API would be a
 * fake — the caption stays on the page under each figure. Reduced
 * motion disables the open/close zoom animation.
 * window.__adesGallery reports readiness for QA, like window.__ades3d.
 */
function galleryScript(contract) {
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  if (!patterns.includes('photoswipe-lightbox-gallery')) return '';
  return `<script type="module">
(function () {
  "use strict";
  window.__adesGallery = { ready: false, reason: null };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var started = false;
  function start() {
    if (started) return;
    started = true;
    import("./vendor/photoswipe-lightbox.esm.min.js").then(function (mod) {
      var PhotoSwipeLightbox = mod.default;
      var lightbox = new PhotoSwipeLightbox({
        gallery: ".workshop .figures",
        children: "a.pswp-link",
        pswpModule: function () { return import("./vendor/photoswipe.esm.min.js"); },
        showHideAnimationType: reduced ? "none" : "zoom",
        zoom: !reduced,
        // Fase 30 (WDG TOUCH-06/AP-14): alternatif tap/click/keyboard
        // untuk gesture lightbox dideklarasikan eksplisit — klik
        // membuka/menutup, panah + Esc menavigasi. Tanpa ini checker
        // hanya melihat nama "swipe" tanpa alternatif yang terdeklarasi.
        arrowKeys: true,
        escKey: true,
        clickToCloseNonZoomable: true
      });
      lightbox.init();
      window.__adesGallery.ready = true;
    }).catch(function (err) {
      window.__adesGallery.reason = "lightbox import failed: " + (err && err.message);
    });
  }
  var gallery = document.querySelector(".workshop .figures");
  if (!gallery) { window.__adesGallery.reason = "no gallery on page"; return; }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: "600px" });
    io.observe(gallery);
  } else {
    start();
  }
})();
</script>`;
}

// ------------------------------------------------------- section builders ---

// Fase 14 (C-07): the section head is declared per section
// (sections[].head: { kicker?, title?, sub?, style? }). Kicker/sub are
// optional; style 'center' centres, 'minimal' renders the title only,
// 'sub-first' puts the sub above the title. Without a head declaration
// the legacy fields (section.kicker/sub + content headline) still render.
function sectionHead(ctx, section, { center = false, skipSub = false } = {}) {
  const { contract, content } = ctx;
  const head = section.head ?? {};
  const h2 = head.title ?? content.headlines?.[section.name];
  if (!h2) ctx.placeholders.push(`H2 headline for section "${section.name}" (not specified by contract v2.7)`);
  const dark = ctx.onDark ? '' : ' kicker-dark';
  const isCenter = center || head.style === 'center';
  const minimal = head.style === 'minimal';
  const kicker = minimal ? '' : (head.kicker ?? section.kicker ?? '');
  const sub = (skipSub || minimal) ? '' : (head.sub ?? section.sub ?? '');
  const subHtml = sub ? `        <p>${escapeHtml(sub)}</p>` : '';
  const kickerHtml = kicker ? `        <p class="kicker${dark}">${escapeHtml(kicker)}</p>` : '';
  const titleHtml = `        <h2 id="${sectionId(section)}-title">${h2 ? escapeHtml(h2) : 'TODO: headline'}</h2>`;
  // Fase 14 (v9): varied heads.
  //   'none'      — no visible head at all; the h2 is visually-hidden so
  //                  the section's aria-labelledby stays valid.
  //   'numeral'   — RETIRED Fase 16: V6 (anti-default) melarang numeral
  //                  kepala di luar langkah proses; numeral di-map ke
  //                  'statement' + warning (bukan error — kontrak lama
  //                  tetap build). Tidak ada kontrak contoh lain yang
  //                  memakai 'numeral' di kepala section (grep 12 Des).
  //   'statement' — the title alone is the head (no kicker).
  if (head.style === 'none') {
    return `        <h2 id="${sectionId(section)}-title" class="visually-hidden">${h2 ? escapeHtml(h2) : 'TODO: headline'}</h2>`;
  }
  if (head.style === 'numeral') {
    ctx.warnings.push(`head.style "numeral" di section "${section.name}" sudah pensiun (Fase 16, V6) — di-render sebagai 'statement' tanpa numeral`);
  }
  if (head.style === 'statement') {
    const parts = [
      `      <div class="section-head${isCenter ? ' center' : ''}${ctx.rv()}">`,
      titleHtml, subHtml,
      '      </div>',
    ];
    return parts.filter((p) => p !== '').join('\n');
  }
  const parts = [
    `      <div class="section-head${isCenter ? ' center' : ''}${ctx.rv()}">`,
  ];
  if (head.style === 'sub-first') parts.push(subHtml, kickerHtml, titleHtml);
  else parts.push(kickerHtml, titleHtml, subHtml);
  parts.push('      </div>');
  return parts.filter((p) => p !== '').join('\n');
}

// ------------------------------------------------------- hero renderers ---
// Fase 14 (C-03/C-04/C-11): the hero is dispatched on hero.framing —
// each framing is its own composition (element order, photo placement,
// hierarchy). There is no single hardcoded kicker→H1→numeral→sub→facts→
// pill→CTA order and no absolute right-photo as the only form. H1 colour
// is a per-line tone declaration (C-04); the wordmark is one framing
// (monument-wordmark, C-11), not the monument default.

function heroSectionOf(contract) {
  const sections = contract.sections ?? [];
  return sections.find((s) => s.layoutPattern === 'hero') ?? sections[0] ?? {};
}
function heroPhotoData(ctx) {
  const { contract, content } = ctx;
  const hero = contract.hero ?? {};
  const photo = (contract.imagery ?? []).find((im) => im.role === 'hero') ?? {};
  return { hero, photo, alt: content.heroAlt ?? hero.photo?.evidence ?? '', caption: content.heroPhotoCaption ?? 'Foto ilustrasi berlisensi.' };
}
function heroAnnoHtml(ctx) {
  const { contract, content } = ctx;
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  const anno = content.heroAnnotations ?? {};
  const dots = Array.isArray(anno.dots) ? anno.dots : [];
  if (!patterns.includes('annotated-hero-photo') || dots.length === 0) return '';
  return `
      <button class="eye-toggle" id="anno-toggle" type="button" aria-pressed="false" aria-controls="hero-anno" aria-label="${escapeAttr(anno.toggleLabel ?? 'Lihat anotasi foto')}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/></svg></button>
      <div class="hero-anno" id="hero-anno" aria-hidden="true" hidden>${dots.map((d) => `
        <span class="anno-dot" style="left:${Number(d.x)}%;top:${Number(d.y)}%"></span>
        <span class="anno-label" style="left:${Number(d.x)}%;top:${Number(d.y)}%">${escapeHtml(d.label)}</span>`).join('')}
      </div>`;
}
function heroPhotoFigure(ctx) {
  const { contract, content } = ctx;
  const { hero, photo, alt, caption } = heroPhotoData(ctx);
  const src = hero.visualAssetPath ?? photo.localFile ?? '';
  if (!src) {
    ctx.placeholders.push('hero framing needs a hero photo (hero.visualAssetPath or an imagery entry with role "hero") — no photo emitted');
    return `      <p class="todo">TODO: foto hero — deklarasikan hero.visualAssetPath atau imagery role "hero".</p>`;
  }
  const scrub = (contract.motion?.patterns ?? []).some((p) => /scrub/.test(p.pattern ?? '')) ? ' data-scrub' : '';
  const badgeHtml = content.heroBadge
    ? `\n      <p class="hero-badge">${escapeHtml(content.heroBadge)}</p>` : '';
  return `    <figure class="hero-photo">
      <img src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" width="${cropDims(photo).width}" height="${cropDims(photo).height}" fetchpriority="high"${scrub}>${heroAnnoHtml(ctx)}
      <figcaption>${escapeHtml(caption)}</figcaption>${badgeHtml}
    </figure>`;
}
function heroH1Html(ctx, id = 'hero-title') {
  const hero = ctx.contract.hero ?? {};
  const lines = Array.isArray(hero.h1Lines) ? hero.h1Lines : [];
  const hidden = ctx.contract.hero?.framing === 'monument-wordmark';
  const h1Html = lines.map((line, i) => {
    const tone = h1LineTone(hero, i, line);
    if (!['plain', 'highlight', 'action'].includes(tone)) ctx.placeholders.push(`hero.h1Lines[${i}].tone "${tone}" tidak dikenal — dipakai sebagai plain (tone yang didukung: plain, highlight, action)`);
    return `<span class="${h1ToneClass(tone)}">${escapeHtml(h1LineText(line))}</span>`;
  }).join('<br>\n        ');
  return `      <h1 id="${id}"${hidden ? ' class="visually-hidden"' : ''}>
        ${h1Html}
      </h1>`;
}
function heroKickerHtml(ctx) {
  // Fase 14 (v9): no kicker declared -> no element at all (an empty
  // <p class="kicker"></p> is a phantom element the QA probes would see).
  const heroSection = heroSectionOf(ctx.contract);
  const kicker = heroSection.kicker ?? '';
  if (!kicker) return '';
  return `      <p class="kicker">${escapeHtml(kicker)}</p>`;
}
// Fase 24 (C-17): heroNumeralHtml DIHAPUS. Numeral waktu hero
// (.hero-time, angka besar + unit dari hero.liveStatus) adalah komposisi
// hero Roda — jam buka sebagai elemen dominan. Status buka kini HANYA
// sebagai pill kecil (heroFactsHtml / heroLivePillHtml, seperti
// evidence-strip): waktu mendukung janji, bukan menjadi elemen terbesar
// hero (HR-1: tipografi modest, foto memimpin).
function heroSubHtml(ctx) {
  const heroSection = heroSectionOf(ctx.contract);
  const sub = ctx.content.heroSub ?? heroSection.sub ?? '';
  // Fase 22 (run pilot-e2e-5): no sub declared -> no element at all (an
  // empty <p class="hero-sub"></p> is a phantom block the F12 probe counts
  // before the first CTA — the evidence-strip hero drops the sub entirely).
  if (!sub) return '';
  return `      <p class="hero-sub">${escapeHtml(sub)}</p>`;
}
function heroFactsHtml(ctx) {
  const { contract, content } = ctx;
  const hero = contract.hero ?? {};
  const facts = Array.isArray(content.heroFacts) && content.heroFacts.length > 0
    ? content.heroFacts
    : String(hero.evidence ?? '').split('·').map((s) => s.trim()).filter(Boolean);
  const factsHtml = facts.map((f) => `<span>${f}</span>`).join('');
  const statusInitial = content.statusPillInitial ?? 'Memeriksa jam buka…';
  // F12: baris fakta bukan blok prosa — <div>, bukan <p>, agar tidak
  // dihitung sebagai blok teks sebelum aksi hero (kicker + H1 + sub = 2).
  return `      <div class="hero-facts">${factsHtml}<span class="status" id="statusPill" role="status" aria-live="polite">${escapeHtml(statusInitial)}</span></div>`;
}
function heroCtaHtml(ctx) {
  const hero = ctx.contract.hero ?? {};
  return `      <div class="hero-cta">
        <a class="cta btn" href="${escapeAttr(hero.primaryCTA?.destination ?? '#pesan')}">${escapeHtml(hero.primaryCTA?.label ?? 'Booking')}</a>
        ${hero.secondaryCTA ? `<a class="ghost" href="${escapeAttr(hero.secondaryCTA.destination)}">${escapeHtml(hero.secondaryCTA.label)}</a>` : ''}
      </div>`;
}
function heroMarkers(ctx) {
  const patterns = (ctx.contract.motion?.patterns ?? []).map((p) => p.pattern ?? '');
  return {
    pin: patterns.some((p) => /pin/.test(p)) ? ' data-pin' : '',
  };
}

function renderHeroFullBleed(ctx) {
  const { pin } = heroMarkers(ctx);
  return `  <!-- HERO: full-bleed-photo — one photo field, copy overlaid -->
  <section class="hero hero-framing-full-bleed-photo" aria-labelledby="hero-title"${pin}>
${heroPhotoFigure(ctx)}
    <div class="wrap">
${heroKickerHtml(ctx)}
${heroH1Html(ctx)}
${heroSubHtml(ctx)}
${heroFactsHtml(ctx)}
${heroCtaHtml(ctx)}
    </div>
  </section>`;
}
function renderHeroImmersive(ctx) {
  const { pin } = heroMarkers(ctx);
  return `  <!-- HERO: immersive-image — the photo dominates, copy sits low over it -->
  <section class="hero hero-framing-immersive-image" aria-labelledby="hero-title"${pin}>
${heroPhotoFigure(ctx)}
    <div class="wrap">
${heroKickerHtml(ctx)}
${heroH1Html(ctx)}
${heroSubHtml(ctx)}
${heroFactsHtml(ctx)}
${heroCtaHtml(ctx)}
    </div>
  </section>`;
}
function renderHeroEditorial(ctx) {
  const { pin } = heroMarkers(ctx);
  const hero = ctx.contract.hero ?? {};
  // Bukti di bawah CTA (qa-commercial #1 KEEP — sama seperti demo-led:
  // hero.evidence HARUS muncul di render, kalau tidak commercial FAIL).
  // Di kolom copy (bukan kolom foto): kolom copy 405px vs kolom foto
  // 695px di 1440 — evidence ~64px tidak mengubah tinggi hero. Di
  // <=640px evidence disembunyikan (display:none di bawah): hero mobile
  // sudah tepat 844px (T01) dan fakta yang sama sudah ada di heroSub +
  // facts row (25 kata < ambang F25 40 kata).
  const evidenceHtml = hero.evidence
    ? `      <p class="hero-evidence">${escapeHtml(hero.evidence)}</p>`
    : '';
  return `  <!-- HERO: editorial-asymmetric — copy column, offset photo column -->
  <section class="hero hero-framing-editorial-asymmetric" aria-labelledby="hero-title"${pin}>
    <div class="wrap hero-editorial">
      <div>
${heroKickerHtml(ctx)}
${heroH1Html(ctx)}
${heroSubHtml(ctx)}
${heroCtaHtml(ctx)}
${evidenceHtml}
      </div>
      <div>
${heroPhotoFigure(ctx)}
${heroFactsHtml(ctx)}
      </div>
    </div>
  </section>`;
}
function renderHeroTextLed(ctx) {
  const { pin } = heroMarkers(ctx);
  const hasPhoto = Boolean(ctx.contract.hero?.visualAssetPath ?? (ctx.contract.imagery ?? []).find((im) => im.role === 'hero')?.localFile);
  return `  <!-- HERO: text-led — copy carries the hero; the photo (if any) is a band below -->
  <section class="hero hero-framing-text-led" aria-labelledby="hero-title"${pin}>
    <div class="wrap">
${heroKickerHtml(ctx)}
${heroH1Html(ctx)}
${heroSubHtml(ctx)}
${heroFactsHtml(ctx)}
${heroCtaHtml(ctx)}
${hasPhoto ? heroPhotoFigure(ctx) : ''}
    </div>
  </section>`;
}
function renderHeroInteractionLed(ctx) {
  const { pin } = heroMarkers(ctx);
  const inter = ctx.contract.hero?.interaction ?? null;
  if (!inter) ctx.placeholders.push('hero.interaction tidak dideklarasikan untuk framing interaction-led — kotak demo dirender sebagai TODO (Fase 14 C-03)');
  const demoHtml = inter
    ? `      <div class="hero-demo" data-hero-interaction="${escapeAttr(inter.kind ?? 'demo')}">
        <p><b>${escapeHtml(inter.label ?? 'Coba langsung')}</b></p>
        ${inter.note ? `<p>${escapeHtml(inter.note)}</p>` : ''}
      </div>`
    : `      <div class="hero-demo">${TODO('elemen interaktif hero — deklarasikan hero.interaction { kind, label, note }')}</div>`;
  return `  <!-- HERO: interaction-led — copy + a live interactive element -->
  <section class="hero hero-framing-interaction-led" aria-labelledby="hero-title"${pin}>
    <div class="wrap">
${heroKickerHtml(ctx)}
${heroH1Html(ctx)}
${heroSubHtml(ctx)}
${demoHtml}
${heroFactsHtml(ctx)}
${heroCtaHtml(ctx)}
    </div>
  </section>`;
}
function renderHeroDemoLed(ctx) {
  // Fase 14 (v9): demo-led hero — statement H1 + a LIVE demo of the real
  // product embedded in the hero (iframe, scrollable) + fallback link.
  // No kicker, no numeral, no facts row, no status pill, no photo panel.
  // hero.demo = { url, label, fallbackLabel }; without it the frame is an
  // honest TODO, never a faked screenshot.
  const hero = ctx.contract.hero ?? {};
  const demo = hero.demo ?? null;
  if (!demo) ctx.placeholders.push('hero.demo tidak dideklarasikan untuk framing demo-led — frame demo dirender sebagai TODO (Fase 14 v9)');
  const { pin } = heroMarkers(ctx);
  // Bukti di bawah demo (qa-commercial #1 KEEP: hero evidence muncul di
  // render) — satu baris fakta yang bisa dicek, bukan facts row + pill.
  const evidenceHtml = hero.evidence
    ? `      <p class="hero-evidence">${escapeHtml(hero.evidence)}</p>`
    : '';
  // Amandemen facade (12 Des 2026): poster adalah hero.visualAssetPath
  // (tangkapan layar situs yang sama dengan demo) — di-render sebagai <img>
  // nyata (V2_2 KEEP + qa-commercial #5/#7 menuntut aset yang dideklarasikan
  // benar-benar di-render). Klik poster memuat iframe demo hidup; bila
  // iframe gagal/diblokir, poster + tautan fallback tetap tampil. Poster
  // eager + berdimensi (R-LAZY HARD: hero <img> wajib fetchpriority high +
  // width/height).
  const poster = hero.visualAssetPath ?? '';
  const posterAlt = hero.photo?.evidence ?? hero.visualSubject ?? 'Demo hidup';
  const demoHtml = demo
    ? `      <div class="hero-demo-frame">
        <div class="hero-demo-facade" data-demo-url="${escapeAttr(demo.url)}">
          ${poster ? `<img src="${escapeAttr(poster)}" alt="${escapeAttr(posterAlt)}" width="1440" height="900" fetchpriority="high">` : ''}
          <button type="button" class="hero-demo-load">${escapeHtml(demo.label ?? 'Buka demo hidup')}</button>
        </div>
        <p class="hero-demo-fallback"><a href="${escapeAttr(demo.url)}" target="_blank" rel="noopener">${escapeHtml(demo.fallbackLabel ?? 'Buka demo di tab baru')}</a></p>
      </div>
      <script>(function(){var f=document.querySelector('.hero-demo-facade');if(!f)return;var b=f.querySelector('.hero-demo-load');if(!b)return;b.addEventListener('click',function(){var u=f.getAttribute('data-demo-url');if(!u)return;var fr=document.createElement('iframe');fr.src=u;fr.title='Demo hidup';fr.setAttribute('loading','lazy');fr.setAttribute('sandbox','allow-scripts allow-same-origin');f.replaceWith(fr);});})();</script>`
    : `      <div class="hero-demo-frame">${TODO('demo hidup — deklarasikan hero.demo { url, label, fallbackLabel }')}</div>`;
  return `  <!-- HERO: demo-led — statement H1 + live product demo embedded -->
  <section class="hero hero-framing-demo-led" id="hero" aria-labelledby="hero-title"${pin}>
    <div class="wrap">
${heroH1Html(ctx)}
${heroSubHtml(ctx)}
${heroCtaHtml(ctx)}
${demoHtml}
${evidenceHtml}
    </div>
  </section>`;
}
function renderHeroMonumentWordmark(ctx) {
  const { contract, content } = ctx;
  const hero = contract.hero ?? {};
  const wm = hero.wordmark ?? {};
  const shortName = content.business?.shortName ?? content.business?.name ?? '';
  const text = wm.text ?? shortName.split(/\s+/).filter(Boolean).pop() ?? '';
  if (!wm.text) ctx.placeholders.push('hero.wordmark.text tidak dideklarasikan — memakai kata terakhir shortName (Fase 14 C-11)');
  const displaySize = typeof contract.type?.scale?.display === 'string' ? contract.type.scale.display : 'clamp(2rem, 9vw, 3.5rem)';
  const scaleAttr = typeof wm.scale === 'number' ? ` style="font-size:calc(${displaySize} * ${wm.scale})"` : '';
  const { pin } = heroMarkers(ctx);
  return `  <!-- HERO: monument-wordmark — giant wordmark over a full-bleed photo -->
  <section class="hero hero-framing-monument-wordmark" aria-labelledby="hero-title"${pin}>
${heroPhotoFigure(ctx)}
    <div class="wrap">
${heroKickerHtml(ctx)}
${heroH1Html(ctx)}
      <p class="hero-wordmark" aria-hidden="true"${scaleAttr}>${escapeHtml(text.toUpperCase())}</p>
${heroSubHtml(ctx)}
${heroFactsHtml(ctx)}
${heroCtaHtml(ctx)}
    </div>
  </section>`;
}

function heroEvidenceStripHtml(ctx) {
  // Fase 22: the evidence strip is hero.evidence split on '|' (run
  // pilot-e2e-5: '·' was replaced — the '·' separator made the strip read
  // as an "A · B · C" meta string, failing hallmark F08 + anti-default V5;
  // the pattern wireframe uses '|' — "angka | angka | angka". '·' is still
  // accepted on split for older contracts). Each fact is escaped; the '|'
  // separators are kept as aria-hidden spans so the full evidence string
  // is still present in the hero text (qa-commercial #1 matches the
  // normalised whole string — normalise() strips both separators alike).
  // No strip at all when no evidence is declared — never an invented fact.
  const hero = ctx.contract.hero ?? {};
  const facts = String(hero.evidence ?? '').split(/[·|]/).map((s) => s.trim()).filter(Boolean);
  if (facts.length === 0) return '';
  const items = facts.map((f) => `<span class="hero-evidence-fact">${escapeHtml(f)}</span>`)
    .join('<span class="hero-evidence-sep" aria-hidden="true">|</span>');
  return `      <p class="hero-evidence-strip">${items}</p>`;
}
function heroLivePillHtml(ctx) {
  // Fase 22: the live open/closed pill, only when declared — initial
  // text from content.statusPillInitial, else the declared
  // hero.liveStatus. It keeps id="statusPill" so the booking script
  // overwrites it with the computed open/closed state on load, exactly
  // like the pill in heroFactsHtml.
  const hero = ctx.contract.hero ?? {};
  const initial = ctx.content.statusPillInitial ?? hero.liveStatus ?? '';
  if (!initial) return '';
  return `      <p class="hero-live"><span class="status" id="statusPill" role="status" aria-live="polite">${escapeHtml(initial)}</span></p>`;
}
function renderHeroEvidenceStrip(ctx) {
  // Fase 22: hero evidence-strip (data/patterns/hero-evidence-strip.json)
  // — short promise H1, then a strip of 3–4 checkable
  // facts directly below the H1, and the primary CTA (+ secondary when
  // declared). The live open/closed pill sits BELOW the CTA (run
  // pilot-e2e-5, hallmark F12: at most 2 text blocks before the first CTA
  // — H1 + strip; a sub + pill above the CTA made 4). The sub is rendered
  // only when declared (heroSubHtml skips an empty sub). NO hero-time
  // numeral: the pattern's warning is that the time must support the
  // promise, never be the biggest element in the hero — so
  // hero.liveStatus appears only as the small live pill's initial text,
  // never as a large numeral. The photo is optional: with a declared
  // hero photo it renders as a band below the CTA (text-led pattern);
  // without one the hero is copy-only and NO placeholder/TODO is
  // emitted — a missing photo is not missing copy, and a TODO box in
  // the hero would break the first impression the framing is judged
  // on. (The validator still requires a visualSubject or
  // visualAssetPath declaration, and qa-commercial #5 still requires a
  // real visual in the hero, so a photo-less build fails that QA check
  // — a known tension, not a compiler failure.)
  const { pin } = heroMarkers(ctx);
  const hasPhoto = Boolean(ctx.contract.hero?.visualAssetPath ?? (ctx.contract.imagery ?? []).find((im) => im.role === 'hero')?.localFile);
  return `  <!-- HERO: evidence-strip — promise H1 + checkable-facts strip + live pill -->
  <section class="hero hero-framing-evidence-strip" aria-labelledby="hero-title"${pin}>
    <div class="wrap">
${heroKickerHtml(ctx)}
${heroH1Html(ctx)}
${heroSubHtml(ctx)}
${heroEvidenceStripHtml(ctx)}
${heroCtaHtml(ctx)}
${heroLivePillHtml(ctx)}
${hasPhoto ? heroPhotoFigure(ctx) : ''}
    </div>
  </section>`;
}

const HERO_FRAMINGS = {
  'demo-led': renderHeroDemoLed,
  'full-bleed-photo': renderHeroFullBleed,
  'immersive-image': renderHeroImmersive,
  'editorial-asymmetric': renderHeroEditorial,
  'evidence-strip': renderHeroEvidenceStrip,
  'text-led': renderHeroTextLed,
  'interaction-led': renderHeroInteractionLed,
  'monument-wordmark': renderHeroMonumentWordmark,
};
// Fase 28: daftar id framing untuk guard derivasi —
// scripts/reference-deal.mjs memegang CERMIN daftar ini (bukan impor,
// modul itu murni); test/hero-moment-forms.test.mjs menegaskan
// keduanya sama. Bila menambah framing di sini, tambah juga di cermin.
export const HERO_FRAMING_IDS = Object.keys(HERO_FRAMINGS);
function renderHero(ctx) {
  const framing = ctx.contract.hero?.framing;
  if (typeof framing !== 'string' || framing.length === 0) {
    throw new Error(`ades: hero.framing tidak dideklarasikan — pilih salah satu dari: ${Object.keys(HERO_FRAMINGS).join(', ')} (Fase 14 C-03).`);
  }
  const fn = HERO_FRAMINGS[framing];
  if (!fn) {
    throw new Error(`ades: hero.framing "${framing}" tidak dikenal — pilih salah satu dari: ${Object.keys(HERO_FRAMINGS).join(', ')} (Fase 14 C-03).`);
  }
  return fn(ctx);
}

// Fase 14 (C-10): the handoff is an OPEN registry. 'marquee' stays one
// choice; 'none' and 'static-proof' render no band (the proof-strip
// section carries the static handoff). An unregistered kind fails the
// build in compileContract.
function renderMarquee(ctx) {
  const items = ctx.content.marquee ?? [];
  if (!Array.isArray(items) || items.length === 0) {
    ctx.placeholders.push('marquee handoff: hero.handoff.kind is "marquee" but content.marquee is empty — no band emitted');
    return '';
  }
  const doubled = [...items, ...items];
  const itemsHtml = doubled.map((it) => `<span>${escapeHtml(it)}</span>`).join('');

  return `  <!-- MARQUEE HANDOFF: price + promise band under the hero -->
  <div class="marquee" aria-label="Harga dan janji layanan">
    <div class="marquee-track">${itemsHtml}</div>
  </div>`;
}

export const HANDOFF_RENDERERS = new Map([
  ['none', () => ''],
  ['static-proof', () => ''],
  ['marquee', renderMarquee],
]);
// Fase 24 (C-18): momen yang di-deal -> bentuk galeri yang dirender.
// SATU-SATUNYA sumber peta ini: compileContract memakainya saat build,
// scripts/apply-direction.mjs memakainya saat menulis ulang galleryForm
// section ke bentuk terikat momen (sebelum build). Jangan duplikasi
// peta ini di tempat lain — dua peta akan drift dan saling bertentangan.
// Fase 28: feature-gallery -> feature-grid (galeri feature-led: satu
// foto utama lebar penuh + grid pendukung, semua lightbox).
export const MOMENT_GALLERY_FORMS = { 'lightbox-gallery': 'lightbox-grid', 'horizontal-gallery': 'horizontal-scroll', 'feature-gallery': 'feature-grid' };
export function registerHandoffRenderer(kind, fn) {
  if (typeof kind === 'string' && typeof fn === 'function') HANDOFF_RENDERERS.set(kind, fn);
}

function renderPriceBoard(ctx, section) {
  const { content, contract } = ctx;
  const groups = content.services?.groups ?? [];
  if (groups.length === 0) ctx.placeholders.push(`price-board rows for "${section.name}" (services are in the brief/content pack, not in contract v2.7)`);
  const groupsHtml = groups.map((g) => {
    const items = (g.items ?? []).map((it) => `        <div class="svc${ctx.rv()}">
          <div><div class="svc-name">${escapeHtml(it.name)}</div>${it.desc ? `<div class="svc-desc">${escapeHtml(it.desc)}</div>` : ''}${it.note ? `<p class="svc-note">${it.note}</p>` : ''}</div>
          <div class="svc-price">${escapeHtml(it.price)}</div>
        </div>`).join('\n');
    return `      <hr class="divider" aria-hidden="true">
      <div class="svc-group">
        <h3>${escapeHtml(g.title)}</h3>
${items}
      </div>`;
  }).join('\n');
  // Fase 30 (T10 judge Lensa Timur): tombol penutup price-board adalah
  // aksi yang BERBEDA dari CTA utama (header + hero sudah memakai CTA
  // utama 2x di layar pertama; pengulangan ketiga melanggar T10).
  // Bila content pack mendeklarasikan faqCta (aksi WhatsApp), tombol
  // katalog memakai aksi itu; tanpa deklarasi, perilaku lama bertahan.
  const boardCta = content.faqCta?.url
    ? `<a class="btn" href="${escapeAttr(content.faqCta.url)}"${content.faqCta.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${escapeHtml(content.faqCta.label ?? 'Tanya lewat WhatsApp')}</a>`
    : `<a class="btn" href="${ctx.orderHref}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking')}</a>`;
  return `  <!-- ${section.name.toUpperCase()}: price board -->
  <section class="services" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="svc-groups">
${groupsHtml || `      ${TODO(`service rows for "${section.name}"`)}`}
      </div>
      ${boardCta}
    </div>
  </section>`;
}

function renderSteps(ctx, section) {
  const { contract, content } = ctx;
  const steps = content.steps ?? {};
  const photo = (contract.imagery ?? []).find((im) => im.role === 'offer') ?? {};
  const items = steps.items ?? [];
  if (items.length === 0) ctx.placeholders.push(`step titles/bodies for "${section.name}" (not specified by contract v2.7)`);
  const stepsHtml = items.map((st, i) => `          <div class="step${ctx.rv()}">
            <div class="step-num">${String(i + 1).padStart(2, '0')}</div>
            <h3>${escapeHtml(st.title)}</h3>
            <p>${escapeHtml(st.body)}</p>
          </div>`).join('\n');
  return `  <!-- ${section.name.toUpperCase()}: photo-led steps -->
  <section class="steps" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="steps-grid">
        <figure class="steps-photo">
          <img src="${escapeAttr(photo.localFile ?? '')}" alt="${escapeAttr(steps.photoAlt ?? photo.subject ?? '')}" width="${cropDims(photo).width}" height="${cropDims(photo).height}" loading="lazy">
          <figcaption>${escapeHtml(steps.photoCaption ?? 'Foto ilustrasi berlisensi.')}</figcaption>
        </figure>
        <div>
          <hr class="steps-rule" aria-hidden="true">
${stepsHtml || `          ${TODO(`steps for "${section.name}"`)}`}
        </div>
      </div>
    </div>
  </section>`;
}

// Fase 14 (C-08): the card kind is declared in the contract
// (sections[].cardKind: rule|person|service|proof) or read from the
// section's PURPOSE — never from a regex on the section NAME. Renaming a
// section must not change its rendered form.
function cardKindOf(section, content) {
  if (typeof section.cardKind === 'string' && section.cardKind.length > 0) return section.cardKind;
  const purpose = `${section.purpose ?? ''} ${section.visualIdea ?? ''}`;
  if (/barber|person|orang|staf|staff|team|tim/i.test(purpose)) return 'person';
  if (/kenapa|mengapa|alasan|why|rule|aturan/i.test(purpose)) return 'rule';
  if (/bukti|proof|angka|stat/i.test(purpose)) return 'proof';
  return 'service';
}

/**
 * Card grid (Fase 6B) — one renderer for layoutPattern "card-grid", with
 * the kind from cardKindOf() above:
 * - rule cards when the kind is 'rule' (first card is the lead: it spans
 *   the row and carries a concrete stat);
 * - person cards when the kind is 'person';
 * - service cards when the kind is 'service';
 * - a proof strip when the layoutPattern is 'proof-strip' (or kind 'proof').
 * A card-grid section with none of that data renders a TODO, never
 * invented cards.
 */
function renderCardGrid(ctx, section) {
  const { content, contract } = ctx;
  const cardKind = cardKindOf(section, content);
  // Service cards need descriptions, which live on the GROUPED items
  // (content.services.groups[].items[].desc); the flat list only carries
  // name/price/duration for the form.
  const grouped = (content.services?.groups ?? []).flatMap((g) => g.items ?? []);
  const flat = grouped.length > 0 ? grouped : (content.services?.flat ?? []);
  const priceNum = (it) => Number(String(it.price ?? '').replace(/[^0-9]/g, '')) || 0;

  if (cardKind === 'rule' && content.kenapa) {
    const rules = content.kenapa;
    const cardsHtml = rules.map((r, i) => `        <article class="card${i === 0 && r.stat ? ' lead' : ''}${ctx.rv()}">
          <h3>${escapeHtml(r.title)}</h3>
          <p>${escapeHtml(r.body)}</p>
          ${r.stat ? `<p class="stat">${escapeHtml(r.stat)}</p>` : ''}
        </article>`).join('\n');
    return `  <!-- ${section.name.toUpperCase()}: rule cards -->
  <section class="rules-grid" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <hr class="divider" aria-hidden="true">
      <div class="cards">
${cardsHtml}
      </div>
    </div>
  </section>`;
  }

  if (cardKind === 'person' && content.barbers) {
    const barbers = content.barbers;
    const cardsHtml = barbers.map((b) => {
      // Barber photo (Senja, round 3): content.photo names the asset, the
      // contract's imagery entry carries its dimensions + credit. No
      // photo in the content pack -> no <img> (nothing invented).
      const im = (contract.imagery ?? []).find((x) => x.localFile === b.photo);
      const dims = im ? cropDims(im) : null;
      const photoHtml = b.photo
        ? `          <img class="card-photo" src="${escapeAttr(b.photo)}" alt="${escapeAttr(b.photoAlt ?? `Foto ${b.name}`)}"${dims ? ` width="${dims.width}" height="${dims.height}"` : ''} loading="lazy">
`
        : '';
      return `        <article class="card${ctx.rv()}">
${photoHtml}          <h3>${escapeHtml(b.name)}</h3>
          ${b.badge ? `<span class="card-flag">${escapeHtml(b.badge)}</span>` : ''}
          <p><b>${escapeHtml(b.specialty)}</b></p>
          ${b.blurb ? `<p>${escapeHtml(b.blurb)}</p>` : ''}
          ${Array.isArray(b.handles) && b.handles.length > 0 ? `<p class="handles">Pegang: ${escapeHtml(b.handles.join(', '))}</p>` : ''}
          <a class="pick btn" href="${ctx.orderHref}" data-pick-barber="${escapeAttr(b.name)}">Pilih ${escapeHtml(b.name)}</a>
        </article>`;
    }).join('\n');
    return `  <!-- ${section.name.toUpperCase()}: barber cards -->
  <section class="barbers" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <hr class="divider" aria-hidden="true">
      <div class="cards">
${cardsHtml}
      </div>
    </div>
  </section>`;
  }

  // C1 — proof strip (Fase 11, S1): a proof-strip section renders
  // content.proofStrip [{stat, label}] as a horizontal stat strip, NOT a
  // card grid. The strip is deliberately a different composition from the
  // Kenapa rule cards (flex row, no .cards grid, no divider): the v2.3
  // rhythm gate forbids adjacent sections sharing a layout signature, and
  // a strip that looks like another card grid IS another card grid.
  // Inserted BEFORE the service-cards branch.
  if ((section.layoutPattern === 'proof-strip' || cardKind === 'proof') && Array.isArray(content.proofStrip)) {
    const statsHtml = content.proofStrip.map((p) => `        <div class="proof-stat${ctx.rv()}">
          <p class="stat">${escapeHtml(p.stat)}</p>
          <p>${escapeHtml(p.label)}</p>
        </div>`).join('\n');
    return `  <!-- ${section.name.toUpperCase()}: proof strip -->
  <section class="proof-strip"${ctx.afterHero ? ' data-static-handoff' : ''} id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <hr class="divider" aria-hidden="true">
      <div class="strip">
${statsHtml}
      </div>
    </div>
  </section>`;
  }

  if (cardKind === 'service' && flat.length > 0) {
    const cardsHtml = flat.map((it) => {
      const featured = typeof it.note === 'string' && /paling laris/i.test(it.note);
      return `        <article class="card${featured ? ' featured' : ''}${ctx.rv()}">
          <h3>${escapeHtml(it.name)}</h3>
          ${it.desc ? `<p>${escapeHtml(it.desc)}</p>` : ''}
          ${it.durationMin ? `<p class="dur">${Number(it.durationMin)} menit</p>` : ''}
          <p class="price">${escapeHtml(it.price)}</p>
          ${it.note ? `<span class="note">${escapeHtml(it.note)}</span>` : ''}
          <a class="pick btn" href="${ctx.orderHref}" data-pick-service="${escapeAttr(it.name)}">Pilih layanan ini</a>
        </article>`;
    }).join('\n');
    // Dimensional price-range annotation (Arunika): the range line under
    // the cards, computed from the same price list — cheapest service on
    // the left, fullest package on the right.
    const patterns = (ctx.contract.patterns ?? []).map((p) => p.pattern ?? p);
    let dimHtml = '';
    if (patterns.includes('dimensional-price-range-annotation')) {
      const sorted = [...flat].sort((a, b) => priceNum(a) - priceNum(b));
      const min = sorted[0];
      const max = sorted[sorted.length - 1];
      const label = content.services?.rangeLabel ?? 'Rentang harga layanan';
      dimHtml = `
      <p class="dim-note${ctx.rv()}"><span>${escapeHtml(min.price)} | ${escapeHtml(min.name)}</span><span class="dim-track" aria-hidden="true"></span><span class="dim-label">${escapeHtml(label)}</span><span class="dim-track" aria-hidden="true"></span><span>${escapeHtml(max.name)} | ${escapeHtml(max.price)}</span></p>`;
    }
    return `  <!-- ${section.name.toUpperCase()}: service cards -->
  <section class="services-cards" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <hr class="divider" aria-hidden="true">
      <div class="cards">
${cardsHtml}
      </div>${dimHtml}
    </div>
  </section>`;
  }

  ctx.placeholders.push(`card-grid content for "${section.name}" (no barbers, kenapa rules, or services in the content pack — nothing invented)`);
  return `  <section class="cards-empty" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      ${TODO(`card-grid content for "${section.name}"`)}
    </div>
  </section>`;
}

/**
 * Process (Fase 6B) — photo-less numbered steps. The old renderSteps always
 * emits an <img> from the imagery role "offer"; Senja's and Arunika's
 * process sections have NO photo (the numbers are the decoration), so they
 * get this renderer instead. Sticky scrollytelling (Arunika) when the
 * contract declares the sticky-scrollytelling-process pattern: the big
 * number + rail pin on the left while the steps scroll past.
 */
function renderProcess(ctx, section) {
  const { content, contract } = ctx;
  const items = content.steps?.items ?? [];
  if (items.length === 0) ctx.placeholders.push(`step titles/bodies for "${section.name}" (not specified by contract v2.7)`);
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  const sticky = patterns.includes('sticky-scrollytelling-process');
  const stepsHtml = items.map((st, i) => `          <li class="pstep${ctx.rv()}">
            <div class="pstep-num">${String(i + 1).padStart(2, '0')}</div>
            <h3>${escapeHtml(st.title)}</h3>
            <p>${escapeHtml(st.body)}</p>
          </li>`).join('\n');
  if (sticky) {
    // Round 3: the section head lives INSIDE the pin column (the
    // original's .proses-pin holds the sec-head + big number + cap), so
    // the pin's content span matches the steps column (v2.4 balance).
    // The caption is a badge — the section's 4th component kind.
    return `  <!-- ${section.name.toUpperCase()}: sticky scrollytelling process -->
  <section class="process" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
      <div class="process-sticky">
        <div class="process-pin">
${sectionHead(ctx, section)}
          <div class="process-big" aria-hidden="true">01</div>
          <p class="process-now badge">Langkah yang sedang kamu baca</p>
          <div class="process-track divider" aria-hidden="true"><span class="process-fill"></span></div>
        </div>
        <ol class="process-steps">
${stepsHtml || `          <li>${TODO(`steps for "${section.name}"`)}</li>`}
        </ol>
      </div>
    </div>
  </section>`;
  }
  return `  <!-- ${section.name.toUpperCase()}: numbered process, no photo -->
  <section class="process" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="process-rail divider" aria-hidden="true"></div>
      <ol class="process-list">
${stepsHtml || `        <li>${TODO(`steps for "${section.name}"`)}</li>`}
      </ol>
    </div>
  </section>`;
}

/** Testimonials (Fase 6B): quote cards from content.testimonials.
 * Fase 13: a testimonial flagged `example: true` is a fictional
 * illustration — it renders a visible "Contoh" badge and the section
 * carries a plain-language note. The badge is emitted by the compiler,
 * never left to the content author: an example without a badge cannot
 * be built. Attribution shows role + org (+ outcome) when present,
 * falling back to the older service/area fields used by Arunika. */
function renderTestimonials(ctx, section) {
  const { content } = ctx;
  const items = content.testimonials ?? [];
  if (items.length === 0) ctx.placeholders.push(`testimonials for "${section.name}" (not specified by contract v2.7)`);
  const hasExample = items.some((t) => t.example === true);
  const cardsHtml = items.map((t) => {
    const who = [t.role, t.org].filter(Boolean).join(', ')
      || [t.service, t.area].filter(Boolean).join(' \u00b7 ');
    const badge = t.example === true
      ? ` <span class="example-badge">Contoh &mdash; ilustrasi, bukan klien nyata</span>` : '';
    // Fase 16 (V4): outcome adalah elemen display sendiri (bukan span di
    // dalam figcaption) + context/rating opsional — tiap testimoni punya
    // struktur anak yang berbeda, bukan 3 figure identik.
    const outcome = t.outcome ? `\n          <p class="outcome">${escapeHtml(t.outcome)}</p>` : '';
    const context = t.context ? `\n          <p class="context">${escapeHtml(t.context)}</p>` : '';
    const rating = t.rating ? `\n          <p class="rating">${escapeHtml(t.rating)}</p>` : '';
    return `        <figure class="quote${ctx.rv()}">
          <blockquote>&ldquo;${escapeHtml(t.quote)}&rdquo;</blockquote>
          <figcaption><b>${escapeHtml(t.name)}</b>${who ? `, ${escapeHtml(who)}` : ''}${badge}</figcaption>${outcome}${context}${rating}
        </figure>`;
  }).join('\n');
  const noteHtml = hasExample
    ? `\n      <p class="example-note">Contoh ilustrasi, bukan kata klien nyata.</p>` : '';
  return `  <!-- ${section.name.toUpperCase()}: testimonials -->
  <section class="testimonials" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}${noteHtml}
      <div class="quotes">
${cardsHtml || `        ${TODO(`testimonials for "${section.name}"`)}`}
      </div>
    </div>
  </section>`;
}

/** Case studies (Fase 13): result cards from content.caseStudies.
 * Same honesty rule as testimonials: an item flagged `example: true`
 * renders a visible "Studi kasus contoh" badge and the section carries
 * a plain-language note. A section with no data renders a TODO, never
 * invented cases. */
function renderCaseStudies(ctx, section) {
  const { content } = ctx;
  const items = content.caseStudies ?? [];
  if (items.length === 0) ctx.placeholders.push(`case studies for "${section.name}" (not specified by contract v2.7)`);
  const hasExample = items.some((c) => c.example === true);
  const cardsHtml = items.map((c) => `        <article class="case${ctx.rv()}">
          <h3>${escapeHtml(c.name)}</h3>
          ${c.kind ? `<p class="case-kind">${escapeHtml(c.kind)}</p>` : ''}
          ${c.detail ? `<p>${escapeHtml(c.detail)}</p>` : ''}
          ${c.timeline ? `<p class="case-timeline">${escapeHtml(c.timeline)}</p>` : ''}
          ${c.result ? `<p class="case-result">${escapeHtml(c.result)}</p>` : ''}
          ${c.quote ? `<blockquote class="case-quote">&ldquo;${escapeHtml(c.quote)}&rdquo;</blockquote>` : ''}
          ${c.example === true ? `<p><span class="example-badge">Studi kasus contoh &mdash; ilustrasi, bukan klien nyata</span></p>` : ''}
        </article>`).join('\n');
  const noteHtml = hasExample
    ? `\n      <p class="example-note">Contoh ilustrasi, bukan hasil klien nyata.</p>` : '';
  return `  <!-- ${section.name.toUpperCase()}: case studies -->
  <section class="case-studies" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}${noteHtml}
      <hr class="divider" aria-hidden="true">
      <div class="cases">
${cardsHtml || `        ${TODO(`case studies for "${section.name}"`)}`}
      </div>
    </div>
  </section>`;
}

/** CTA band (Fase 6B): closing question + booking button (+ optional 2nd link). */
function renderCtaBand(ctx, section) {
  const { content, contract } = ctx;
  const band = content.ctaBand ?? {};
  const primaryLabel = band.primaryLabel ?? contract.hero?.primaryCTA?.label ?? 'Booking';
  const secondaryLabel = band.secondaryLabel ?? null;
  const secondaryHref = band.secondaryHref ?? null;
  return `  <!-- ${section.name.toUpperCase()}: closing CTA band -->
  <section class="cta-band" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      ${band.tagline ? `<p class="tagline">${escapeHtml(band.tagline)}</p>` : ''}
      <div class="cta-row${ctx.rv()}">
        <a class="cta btn" href="${ctx.orderHref}">${escapeHtml(primaryLabel)}</a>
        ${secondaryLabel && secondaryHref ? `<a class="ghost" href="${escapeAttr(secondaryHref)}">${escapeHtml(secondaryLabel)}</a>` : ''}
      </div>
    </div>
  </section>`;
}

/**
 * Lucide icons (Fase 8): the compiler's first icon component. Inline SVG in
 * the Lucide 24x24 stroke style (stroke=currentColor, stroke-width 2, round
 * caps/joins; Lucide itself is ISC, registry record `lucide`). Only the
 * icons in this map exist — an unknown name renders nothing and warns, so
 * a contract can never claim an icon it does not get. Paths are simple
 * geometric shapes in the Lucide style, written for this map.
 */
const LUCIDE_ICONS = {
  'zap': '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  'layers': '<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>',
  'move': '<path d="M5 9l-3 3 3 3"/><path d="M9 5l3-3 3 3"/><path d="M15 19l-3 3-3-3"/><path d="M19 9l3 3-3 3"/><path d="M2 12h20"/><path d="M12 2v20"/>',
  'type': '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  'layout-grid': '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  'sparkles': '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/>',
  'compass': '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  'pen': '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
  'search': '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/>',
  'megaphone': '<path d="M3 11l18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  'bar-chart': '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M9 12l2 2 4-4"/>',
  'eye': '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>',
  'gauge': '<path d="M12 15l3.5-3.5"/><path d="M20.2 15a8.5 8.5 0 1 0-16.4 0"/>',
  'lock': '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  'globe': '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  'wrench': '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  'code': '<path d="M16 18l6-6-6-6"/><path d="M8 6l-6 6 6 6"/>',
  'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  'image': '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  'video': '<path d="M22 8l-6 4 6 4V8z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  'clipboard-check': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 14l2 2 4-4"/>',
  'check': '<path d="M20 6 9 17l-5-5"/>',
  'arrow-right': '<path d="M5 12h14"/><path d="M12 5l7 7-7 7"/>',
  'scale': '<path d="M16 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/><path d="M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  'lightbulb': '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  'hammer': '<path d="M15 12l-8.5 8.5a2.12 2.12 0 1 1-3-3L12 9"/><path d="M17.64 15l-8.49-8.49a2.12 2.12 0 0 1 3-3L20.64 12l-3 3z"/>',
};
// Fase 14 (C-22): the icon map is OPEN. Any name in the map renders; a
// name outside it renders a generic fallback mark (and the caller warns),
// never a silent hole. New verified Lucide names are added with
// registerIcon() — no compiler change needed to use a new icon.
const GENERIC_ICON_PATHS = '<circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 2"/>';
export function registerIcon(name, paths) {
  if (typeof name === 'string' && typeof paths === 'string') LUCIDE_ICONS[name] = paths;
}
function iconSvg(name) {
  const paths = LUCIDE_ICONS[name] ?? GENERIC_ICON_PATHS;
  return `<svg data-lucide="${escapeAttr(name)}" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

/** Reference grid (Fase 6B): the "Dibangun Dengan" wall from content.referenceRepos. */
function renderReferenceGrid(ctx, section) {
  const { content } = ctx;
  // Fase 8: a wall section shows only the cards tagged for it
  // (content.referenceRepos[].section === this section's name). Cards with
  // no `section` tag keep the old behaviour (shown on every wall) so
  // existing contracts render exactly as before.
  const all = content.referenceRepos ?? [];
  const tagged = all.filter((r) => typeof r.section === 'string' && r.section.length > 0);
  const repos = tagged.length > 0 ? all.filter((r) => r.section === section.name) : all;
  if (repos.length === 0) ctx.placeholders.push(`reference cards for "${section.name}" (content.referenceRepos is empty — nothing invented)`);
  const cardsHtml = repos.map((r) => {
    const icon = typeof r.icon === 'string' && r.icon.length > 0 ? iconSvg(r.icon) : '';
    if (typeof r.icon === 'string' && r.icon.length > 0 && !LUCIDE_ICONS[r.icon]) ctx.placeholders.push(`icon "${r.icon}" for "${r.name}" is not in the Lucide map — generic fallback icon emitted (Fase 14 C-22)`);
    return `        <article class="ref-card${ctx.rv()}">
          ${icon ? `<span class="ref-icon">${icon}</span>` : ''}
          <h3>${escapeHtml(r.name)}</h3>
          <p class="ref-component">${escapeHtml(r.component ?? '')}</p>
          <p class="ref-state">${escapeHtml(r.state ?? '')}</p>
          ${r.url ? `<a href="${escapeAttr(r.url)}" target="_blank" rel="noopener">${escapeHtml(r.url)}</a>` : ''}
        </article>`;
  }).join('\n');
  return `  <!-- ${section.name.toUpperCase()}: reference wall -->
  <section class="references" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="refs">
${cardsHtml || `        ${TODO(`reference cards for "${section.name}"`)}`}
      </div>
    </div>
  </section>`;
}

/**
 * Showcase of live sites (Fase 17): the proof room. Three sites built
 * with ADES, each a live link — the featured site (Senja) first, full
 * width, biggest; the rest half-width below. No images: Senja and
 * Arunika have no photos in the repo, and a fake screenshot would be
 * invented proof — text + live link is the honest display.
 * Data: content.showcase[] { name, kind, fact, detail, url, featured? }.
 * A missing/empty showcase renders an honest TODO, never invented sites.
 */
function renderShowcase(ctx, section) {
  const { content } = ctx;
  const items = Array.isArray(content.showcase) ? content.showcase : [];
  if (items.length === 0) ctx.placeholders.push(`showcase sites for "${section.name}" (content.showcase is empty — no sites invented)`);
  const featured = items.find((it) => it?.featured) ?? items[0];
  const rest = items.filter((it) => it !== featured);
  const card = (it, isFeatured) => {
    const url = typeof it?.url === 'string' && it.url.length > 0 ? it.url : '';
    if (!url) ctx.placeholders.push(`showcase site "${it?.name ?? '?'}" has no live URL — link omitted, site not invented`);
    return `        <article class="showcase-card${isFeatured ? ' featured' : ''}">
          <h3>${escapeHtml(it?.name ?? '')}</h3>
          ${it?.kind ? `<p class="showcase-kind">${escapeHtml(it.kind)}</p>` : ''}
          ${it?.fact ? `<p class="showcase-fact">${escapeHtml(it.fact)}</p>` : ''}
          ${it?.detail ? `<p class="showcase-detail">${escapeHtml(it.detail)}</p>` : ''}
          ${url ? `<a class="showcase-link" href="${escapeAttr(url)}" target="_blank" rel="noopener">Buka situs live ${iconSvg('arrow-right')}</a>` : ''}
        </article>`;
  };
  const cardsHtml = [
    ...(featured ? [card(featured, true)] : []),
    ...rest.map((it) => card(it, false)),
  ].join('\n');
  return `  <!-- ${section.name.toUpperCase()}: showcase of live sites -->
    <section class="showcase" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="showcase-grid">
${cardsHtml || `        ${TODO(`showcase sites for "${section.name}"`)}`}
      </div>
    </div>
  </section>`;
}

/** Shared <details> accordion items for the FAQ (Fase 10). Used by
 * renderFaq (contracts with a dedicated 'faq' section). Fase 14 (C-19):
 * the legacy use inside renderGallery is DELETED — FAQ only comes from
 * a 'faq' section; a contract without one simply has no FAQ. */
function faqDetailsHtml(ctx) {
  const { contract, content } = ctx;
  const proof = contract.proof ?? {};
  const faq = content.faq ?? [];
  const faqMin = proof.faqMin ?? 4;
  if (faq.length < faqMin) {
    ctx.placeholders.push(`FAQ: content pack has ${faq.length} entries, proof.faqMin is ${faqMin} — ${faqMin - faq.length} TODO entries added`);
  }
  return faq.slice(0, Math.max(faq.length, faqMin)).map((f, i) => {
    if (i < faq.length) {
      return `        <details id="faq-${i + 1}">
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>`;
    }
    return `        <details id="faq-${i + 1}">
          <summary>TODO: pertanyaan ${i + 1}</summary>
          <p>TODO: jawaban dari brief.</p>
        </details>`;
  }).join('\n');
}

/** FAQ deep-link script (Fase 16, NAV-01/NAV-03): setiap <details> punya
 * id faq-N; hash #faq-N membuka itemnya, dan toggle meng-update hash via
 * history.replaceState (tanpa lompatan halaman). */
function faqScript(contract) {
  const hasFaq = (contract.sections ?? []).some((s) => s.layoutPattern === 'faq');
  if (!hasFaq) return '';
  return `<script>
(function () {
  "use strict";
  function openFromHash() {
    var id = (location.hash || '').replace(/^#/, '');
    if (!id || id.indexOf('faq-') !== 0) return;
    var d = document.getElementById(id);
    if (d && d.tagName === 'DETAILS') d.open = true;
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
  document.querySelectorAll('details[id^="faq-"]').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open && history.replaceState) history.replaceState(null, '', '#' + d.id);
    });
  });
})();
</script>`;
}

function renderGalleryMockupGrid(ctx, section) {
  const { contract, content } = ctx;
  const gallery = content.gallery ?? {};
  const figureOrder = Array.isArray(gallery.figures) ? gallery.figures : null;
  let figures = (contract.imagery ?? []).filter((im) => im.role === 'proof' || im.role === 'supporting');
  if (figureOrder) {
    // The content pack's gallery.figures is the explicit gallery list:
    // filter to it, don't just sort. Other proof-role images (Senja's
    // barber card photos, round 3) are rendered by their own renderer
    // and must not leak into the gallery as extra figures.
    figures = [...figures]
      .filter((im) => figureOrder.includes(im.localFile))
      .sort((a, b) => figureOrder.indexOf(a.localFile) - figureOrder.indexOf(b.localFile));
  }
  const captions = gallery.captions ?? {};
  // Fase 10 — device mockups (Flowbite device-mockups.md, translated to
  // vanilla CSS): landscape screenshots get the laptop frame, portrait
  // shots the phone frame. The <a> is the PhotoSwipe trigger
  // (data-pswp-width/height = the real image size, from the contract's
  // crop); the figcaption stays OUTSIDE the link. Without JS the figure
  // still renders as a captioned screenshot — the lightbox is progressive
  // enhancement, not the proof itself.
  const figuresHtml = figures.map((im) => {
    const dims = cropDims(im);
    const isPhone = dims.height > dims.width;
    const alt = captions[im.localFile]?.alt ?? im.subject ?? '';
    const caption = captions[im.localFile]?.caption ?? `Foto: ${im.subject ?? ''}`;
    const img = `<img src="${escapeAttr(im.localFile)}" alt="${escapeAttr(alt)}" width="${dims.width}" height="${dims.height}" loading="lazy">`;
    const frame = isPhone
      ? `            <span class="mockup mockup-phone"><span class="mockup-notch" aria-hidden="true"></span><span class="mockup-btn left1" aria-hidden="true"></span><span class="mockup-btn left2" aria-hidden="true"></span><span class="mockup-btn right" aria-hidden="true"></span><span class="mockup-screen">${img}</span></span>`
      : `            <span class="mockup mockup-laptop"><span class="mockup-screen">${img}</span></span><span class="mockup-base" aria-hidden="true"><span class="mockup-notch"></span></span>`;
    return `        <figure${ctx.rvAttr()}>
          <a class="pswp-link" href="${escapeAttr(im.localFile)}" data-pswp-width="${dims.width}" data-pswp-height="${dims.height}" aria-label="Buka ukuran penuh: ${escapeAttr(alt)}">
${frame}
          </a>
          <figcaption>${escapeHtml(caption)}</figcaption>
        </figure>`;
  }).join('\n');
  const intro = gallery.intro ?? section.sub;
  return `  <!-- ${section.name.toUpperCase()}: proof gallery — PhotoSwipe lightbox + Flowbite device mockups -->
  <section class="workshop" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section, { skipSub: true })}
      <hr class="divider" aria-hidden="true">
      <p>${escapeHtml(intro)}</p>
      <div class="figures">
${figuresHtml || `        ${TODO(`gallery figures for "${section.name}"`)}`}
      </div>
    </div>
  </section>`;
}

// Fase 14 (C-19): the gallery is a registry of forms. 'mockup-grid'
// (PhotoSwipe + device mockups) stays one choice; 'horizontal-scroll' is
// the scroll-snap form. The legacy FAQ inside the gallery is DELETED —
// FAQ only comes from a 'faq' section.
// Fase 24 (C-18): bila momen yang di-deal mengikat satu bentuk galeri
// (ctx.momentGalleryForm), bentuk itu menjadi default section gallery
// yang tidak mendeklarasikan galleryForm — momen mengikat build.
function renderGallery(ctx, section) {
  const form = section.galleryForm ?? ctx.momentGalleryForm ?? 'mockup-grid';
  const fn = GALLERY_FORMS.get(form);
  if (!fn) {
    throw new Error(`ades: galleryForm "${form}" (section "${section.name}") tidak ada renderer — pilih salah satu dari: ${[...GALLERY_FORMS.keys()].join(', ')} (Fase 14 C-19).`);
  }
  return fn(ctx, section);
}

/** Horizontal-scroll gallery (§2 ★): scroll-snap track, numbered
 * captions, no JS required (the pattern record's pinned GSAP scrub is a
 * heavier alternative, not the default — a scroll-snap gallery works
 * without JS and on touch). */
function renderHorizontalScrollGallery(ctx, section) {
  const { contract, content } = ctx;
  const gallery = content.gallery ?? {};
  const figureOrder = Array.isArray(gallery.figures) ? gallery.figures : null;
  let figures = (contract.imagery ?? []).filter((im) => im.role === 'proof' || im.role === 'supporting');
  if (figureOrder) {
    figures = [...figures]
      .filter((im) => figureOrder.includes(im.localFile))
      .sort((a, b) => figureOrder.indexOf(a.localFile) - figureOrder.indexOf(b.localFile));
  }
  const captions = gallery.captions ?? {};
  const figuresHtml = figures.map((im, i) => {
    const dims = cropDims(im);
    const alt = captions[im.localFile]?.alt ?? im.subject ?? '';
    const caption = captions[im.localFile]?.caption ?? `Foto: ${im.subject ?? ''}`;
    return `        <figure${ctx.rvAttr()}>
          <img src="${escapeAttr(im.localFile)}" alt="${escapeAttr(alt)}" width="${dims.width}" height="${dims.height}" loading="lazy">
          <figcaption><span class="fig-num">${String(i + 1).padStart(2, '0')}</span> ${escapeHtml(caption)}</figcaption>
        </figure>`;
  }).join('\n');
  const intro = gallery.intro ?? section.sub;
  return `  <!-- ${section.name.toUpperCase()}: horizontal-scroll gallery — scroll-snap, numbered captions -->
  <section class="workshop" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section, { skipSub: true })}
      <hr class="divider" aria-hidden="true">
      <p>${escapeHtml(intro)}</p>
      <div class="hscroll-gallery" tabindex="0" role="region" aria-label="Galeri contoh, geser horizontal untuk melihat semua gambar">
${figuresHtml || `        ${TODO(`gallery figures for "${section.name}"`)}`}
      </div>
    </div>
  </section>`;
}

/** Lightbox grid (proof-barbershop, 13 Des 2026): foto biasa (bukan
 * screenshot) yang bisa diklik membuka lightbox PhotoSwipe — bentuk yang
 * diturunkan deal 'lightbox-gallery' butuhkan, yang tidak dimiliki registry:
 * 'mockup-grid' membingkai tiap foto sebagai layar laptop/ponsel (hanya
 * jujur untuk screenshot, dilarang pattern photoswipe-lightbox-gallery
 * whenNotToUse) dan 'horizontal-scroll' tidak punya lightbox sama sekali.
 * Bentuk ini: figure polos (tanpa mockup), <a class="pswp-link"> dengan
 * data-pswp-width/height dari crop kontrak, caption di bawah figure.
 * Mengikat galleryScript() yang sudah ada: selector ".workshop .figures"
 * + children "a.pswp-link", dan pola 'photoswipe-lightbox-gallery' di
 * contract.patterns (yang juga mem-vendor PhotoSwipe via registry). */
function renderGalleryLightboxGrid(ctx, section) {
  const { contract, content } = ctx;
  const gallery = content.gallery ?? {};
  const figureOrder = Array.isArray(gallery.figures) ? gallery.figures : null;
  let figures = (contract.imagery ?? []).filter((im) => im.role === 'proof' || im.role === 'supporting');
  if (figureOrder) {
    figures = [...figures]
      .filter((im) => figureOrder.includes(im.localFile))
      .sort((a, b) => figureOrder.indexOf(a.localFile) - figureOrder.indexOf(b.localFile));
  }
  const captions = gallery.captions ?? {};
  const figuresHtml = figures.map((im) => {
    const dims = cropDims(im);
    const alt = captions[im.localFile]?.alt ?? im.subject ?? '';
    const caption = captions[im.localFile]?.caption ?? `Foto: ${im.subject ?? ''}`;
    return `        <figure${ctx.rvAttr()}>
          <a class="pswp-link" href="${escapeAttr(im.localFile)}" data-pswp-width="${dims.width}" data-pswp-height="${dims.height}" aria-label="Buka ukuran penuh: ${escapeAttr(alt)}">
            <img src="${escapeAttr(im.localFile)}" alt="${escapeAttr(alt)}" width="${dims.width}" height="${dims.height}" loading="lazy">
          </a>
          <figcaption>${escapeHtml(caption)}</figcaption>
        </figure>`;
  }).join('\n');
  const intro = gallery.intro ?? section.sub;
  return `  <!-- ${section.name.toUpperCase()}: lightbox gallery — plain figures, PhotoSwipe lightbox, no device mockups -->
  <section class="workshop" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section, { skipSub: true })}
      <hr class="divider" aria-hidden="true">
      <p>${escapeHtml(intro)}</p>
      <div class="figures">
${figuresHtml || `        ${TODO(`gallery figures for "${section.name}"`)}`}
      </div>
    </div>
  </section>`;
}

/** Feature-led gallery (Fase 28, momen 'feature-gallery'): satu foto
 * utama + grid pendukung, semua lightbox. Bentuk ini: figure pertama
 * merentang penuh (grid-column:1/-1 inline — TANPA CSS baru, supaya
 * area CSS/scaffold tidak tersentuh; bila suatu saat ada class
 * .figures-feature, ganti inline style dengan class itu) + figure
 * pendukung dalam grid .figures yang sama, semuanya
 * <a class="pswp-link"> dengan data-pswp-width/height dari crop
 * kontrak. Mengikat galleryScript() yang sudah ada (selector
 * ".workshop .figures" + children "a.pswp-link") dan pola
 * 'photoswipe-lightbox-gallery' di contract.patterns — sama seperti
 * lightbox-grid, hanya komposisinya yang beda (lead + grid, bukan
 * grid rata). Provenance: dji "large photo gallery left" + meta
 * "hero gallery ~58%" (layoutPatterns korpus,
 * data/reference-learnings/brands.json). */
function renderGalleryFeatureGrid(ctx, section) {
  const { contract, content } = ctx;
  const gallery = content.gallery ?? {};
  const figureOrder = Array.isArray(gallery.figures) ? gallery.figures : null;
  let figures = (contract.imagery ?? []).filter((im) => im.role === 'proof' || im.role === 'supporting');
  if (figureOrder) {
    figures = [...figures]
      .filter((im) => figureOrder.includes(im.localFile))
      .sort((a, b) => figureOrder.indexOf(a.localFile) - figureOrder.indexOf(b.localFile));
  }
  const captions = gallery.captions ?? {};
  const figuresHtml = figures.map((im, i) => {
    const dims = cropDims(im);
    const alt = captions[im.localFile]?.alt ?? im.subject ?? '';
    const caption = captions[im.localFile]?.caption ?? `Foto: ${im.subject ?? ''}`;
    const lead = i === 0 ? ' style="grid-column:1/-1"' : '';
    return `        <figure${lead}${ctx.rvAttr()}>
          <a class="pswp-link" href="${escapeAttr(im.localFile)}" data-pswp-width="${dims.width}" data-pswp-height="${dims.height}" aria-label="Buka ukuran penuh: ${escapeAttr(alt)}">
            <img src="${escapeAttr(im.localFile)}" alt="${escapeAttr(alt)}" width="${dims.width}" height="${dims.height}" loading="lazy">
          </a>
          <figcaption>${escapeHtml(caption)}</figcaption>
        </figure>`;
  }).join('\n');
  const intro = gallery.intro ?? section.sub;
  return `  <!-- ${section.name.toUpperCase()}: feature-grid gallery — lead photo + supporting grid, PhotoSwipe lightbox -->
  <section class="workshop" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section, { skipSub: true })}
      <hr class="divider" aria-hidden="true">
      <p>${escapeHtml(intro)}</p>
      <div class="figures">
${figuresHtml || `        ${TODO(`gallery figures for "${section.name}"`)}`}
      </div>
    </div>
  </section>`;
}

export const GALLERY_FORMS = new Map([
  ['mockup-grid', renderGalleryMockupGrid],
  ['lightbox-grid', renderGalleryLightboxGrid],
  ['horizontal-scroll', renderHorizontalScrollGallery],
  ['feature-grid', renderGalleryFeatureGrid],
]);
export function registerGalleryForm(form, fn) {
  if (typeof form === 'string' && typeof fn === 'function') GALLERY_FORMS.set(form, fn);
}

/** FAQ as its own section (Fase 10, HyperUI pricing-page order: the FAQs
 * sit between the proof and the trial CTA, not buried inside the gallery).
 * Same native <details> accordion as before (pattern
 * faq-accordion-objections) — only the placement changed. The section
 * itself takes id "faq" (sectionId), so the inner wrapper carries no id. */
function renderFaq(ctx, section) {
  const { content } = ctx;
  const faqItems = faqDetailsHtml(ctx);
  // FAQ → WhatsApp escape hatch (Fase 10): a visitor whose question is
  // not answered needs a path to ask. Also the section's 4th component
  // kind (v2.3 needs >= 4: kicker, heading, accordion, button) — the
  // button is a genuine affordance, not a gate ornament.
  const faqCta = content.faqCta ?? null;
  const faqCtaHtml = faqCta && faqCta.url
    ? `\n      <p class="faq-cta"><a class="btn" href="${escapeAttr(faqCta.url)}"${faqCta.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${escapeHtml(faqCta.label ?? 'Tanya lewat WhatsApp')}</a></p>`
    : '';
  return `  <!-- ${section.name.toUpperCase()}: FAQ accordion -->
  <section class="faq-section" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="faq">
${faqItems}
      </div>${faqCtaHtml}
    </div>
  </section>`;
}

function renderTimetable(ctx, section) {
  const { content, contract } = ctx;
  const hours = content.hours ?? {};
  const rows = hours.rows ?? [];
  if (rows.length === 0) ctx.placeholders.push(`timetable rows for "${section.name}" (hours are in the brief/content pack, not in contract v2.7)`);
  const rowsHtml = rows.map((r) => `          <div class="row${r.closed ? ' closed' : ''}" role="row"><span class="day" role="cell">${escapeHtml(r.day)}</span><span class="time${ctx.rv()}" role="cell">${escapeHtml(r.time)}</span></div>`).join('\n');
  const address = hours.address ?? {};
  const mapsHtml = hours.mapsUrl
    ? `\n          <p class="maps-link"><a href="${escapeAttr(hours.mapsUrl)}" target="_blank" rel="noopener">${escapeHtml(hours.mapsLabel ?? 'Buka di Google Maps')}</a></p>` : '';
  const contact = hours.contact ?? null;
  const contactHtml = contact
    ? `\n          <div class="contact-block"><b>${escapeHtml(contact.label ?? 'Kontak')}</b>${contact.href
      ? `<a href="${escapeAttr(contact.href)}" target="_blank" rel="noopener">${escapeHtml(contact.value ?? '')}</a>`
      : escapeHtml(contact.value ?? '')}${contact.note ? `<br>${escapeHtml(contact.note)}` : ''}</div>` : '';
  return `  <!-- ${section.name.toUpperCase()} -->
  <section class="hours" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section, { center: true })}
      <div class="hours-grid">
        <div class="timetable-wrap">
          <div class="timetable" role="table" aria-label="Jam buka ${escapeAttr(content.business?.name ?? '')}">
${rowsHtml || `          ${TODO(`timetable rows for "${section.name}"`)}`}
          </div>${mapsHtml}${contactHtml}
        </div>
        <div class="address${ctx.rv()}">
          <p>${escapeHtml(address.label ?? 'Alamat')}</p>
          <p class="big">${escapeHtml(address.big ?? content.business?.address ?? '')}</p>
          <p>${escapeHtml(address.note ?? '')}</p>
        </div>
      </div>
      <hr class="divider" aria-hidden="true">
      <a class="btn" href="${ctx.orderHref}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking')}</a>
    </div>
  </section>`;
}

/**
 * Fase 14 (C-20): the generic form. Its steps come ONLY from the contract
 * (contract.form.steps[]: { label, kind, options?, hint?, placeholder?,
 * anyLabel?, default? }); kinds: service, person, date, time, text,
 * choice. No "Pilih Barber" step and no "x dari 5" meter are built in —
 * the meter counts the declared steps. Without declared steps the build
 * FAILS (a form with invented steps is worse than none). The legacy Roda
 * select + drop-off form (C-09) is deleted.
 */
function renderForm(ctx, section) {
  const { content, contract } = ctx;
  const form = content.form ?? {};
  const booking = content.booking ?? {};
  const steps = contract.form?.steps;
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new Error(`ades: form section "${section.name}" tanpa contract.form.steps — deklarasikan form.steps[] ({ label, kind, options? }, kind: service|person|date|time|text|choice). Tanpa langkah yang dideklarasikan build gagal (Fase 14 C-20).`);
  }
  const KNOWN_KINDS = new Set(['service', 'person', 'date', 'time', 'text', 'choice']);
  for (const st of steps) {
    if (!KNOWN_KINDS.has(st?.kind)) {
      throw new Error(`ades: form step kind "${st?.kind}" (label "${st?.label ?? ''}") tidak dikenal — kind yang didukung: service, person, date, time, text, choice (Fase 14 C-20).`);
    }
  }
  const services = content.services?.groups ?? [];
  const flat = content.services?.flat ?? services.flatMap((g) => g.items ?? []);
  const rules = (form.rules ?? []).map((r) => `            <li>${r}</li>`).join('\n');
  const miniHours = (form.miniHours ?? []).map((r) => r.closed
    ? `            <div class="row"><span>${escapeHtml(r.label)}</span><span class="closed">${escapeHtml(r.value)}</span></div>`
    : `            <div class="row"><span>${escapeHtml(r.label)}</span><span><b>${escapeHtml(r.value)}</b></span></div>`).join('\n');
  const submitLabel = form.submitLabel ?? contract.hero?.primaryCTA?.label ?? 'Booking';
  const barbers = content.barbers ?? [];
  const hasServiceStep = steps.some((s) => s.kind === 'service');
  const waNumber = typeof booking.waNumber === 'string' && booking.waNumber.replace(/[^0-9]/g, '');

  const stepFieldHtml = steps.map((st, i) => {
    const n = i + 1;
    const label = st.label ?? `Langkah ${n}`;
    const hint = st.hint ? `\n            <p class="hint">${escapeHtml(st.hint)}</p>` : '';
    if (st.kind === 'service') {
      const opts = flat.map((it, j) => {
        const dur = it.durationMin ? ` | ${Number(it.durationMin)} menit` : '';
        return `              <label for="step-${i}-opt-${j}"><input type="radio" id="step-${i}-opt-${j}" name="step-${i}" value="${escapeAttr(it.name)}"${j === 0 ? ' checked' : ''}><span class="opt-card"><b>${escapeHtml(it.name)}</b><span>${escapeHtml(it.price)}${escapeHtml(dur)}</span></span></label>`;
      }).join('\n');
      return `          <fieldset class="opt-group">
            <legend>${n} | ${escapeHtml(label)}</legend>
            <div class="opt-grid">
${opts}
            </div>
          </fieldset>`;
    }
    if (st.kind === 'person') {
      const anyOpt = st.anyLabel
        ? `              <label for="step-${i}-opt-any"><input type="radio" id="step-${i}-opt-any" name="step-${i}" value="${escapeAttr(st.anyLabel)}" checked><span class="opt-card"><b>${escapeHtml(st.anyLabel)}</b><span>Yang sedang kosong</span></span></label>\n` : '';
      const opts = barbers.map((b, j) => {
        const initial = String(b.name ?? '').trim().charAt(0).toUpperCase();
        return `              <label for="step-${i}-opt-${j}"><input type="radio" id="step-${i}-opt-${j}" name="step-${i}" value="${escapeAttr(b.name)}"${j === 0 && !st.anyLabel ? ' checked' : ''}><span class="opt-card"><b>${escapeHtml(initial)}. ${escapeHtml(b.name)}</b><span>${escapeHtml(b.specialty)}</span></span></label>`;
      }).join('\n');
      return `          <fieldset class="opt-group">
            <legend>${n} | ${escapeHtml(label)}</legend>
            <div class="opt-grid">
${anyOpt}${opts}
            </div>
          </fieldset>`;
    }
    if (st.kind === 'date') {
      return `          <div class="field">
            <label for="step-${i}">${n} | ${escapeHtml(label)}</label>
            <input id="step-${i}" name="step-${i}" type="date" autocomplete="off">${hint}
          </div>`;
    }
    if (st.kind === 'time') {
      const slots = Array.isArray(st.options) && st.options.length > 0 ? st.options : (Array.isArray(booking.slots) ? booking.slots : []);
      const def = st.default ?? slots[0] ?? '';
      const opts = slots.map((s, k) => `              <label for="step-${i}-opt-${k}"><input type="radio" id="step-${i}-opt-${k}" name="step-${i}" value="${escapeAttr(s)}"${s === def ? ' checked' : ''}><span class="opt-card">${escapeHtml(s)}</span></label>`).join('\n');
      return `          <fieldset class="opt-group">
            <legend>${n} | ${escapeHtml(label)}</legend>
            <div class="opt-grid slots-grid">
${opts}
            </div>
          </fieldset>`;
    }
    if (st.kind === 'text') {
      return `          <div class="field">
            <label for="step-${i}">${n} | ${escapeHtml(label)}</label>
            <input id="step-${i}" name="step-${i}" type="text" autocomplete="name" placeholder="${escapeAttr(st.placeholder ?? '')}">${hint}
          </div>`;
    }
    // choice: options are strings or { value, label?, note? }
    const opts = (Array.isArray(st.options) ? st.options : []).map((o, k) => {
      const value = typeof o === 'string' ? o : o.value;
      const optLabel = typeof o === 'string' ? o : (o.label ?? o.value);
      const note = typeof o === 'object' && o !== null && o.note ? `<span>${escapeHtml(o.note)}</span>` : '';
      return `              <label for="step-${i}-opt-${k}"><input type="radio" id="step-${i}-opt-${k}" name="step-${i}" value="${escapeAttr(value)}"><span class="opt-card"><b>${escapeHtml(optLabel)}</b>${note}</span></label>`;
    }).join('\n');
    return `          <fieldset class="opt-group">
            <legend>${n} | ${escapeHtml(label)}</legend>
            <div class="opt-grid">
${opts}
            </div>
          </fieldset>`;
  }).join('\n');

  // The live summary lives OUTSIDE the <form>, in a sticky dark aside in
  // the right column — one row per declared step, plus a total only when
  // a service step exists. Inside the form, qa-site would read an
  // always-visible summary as a confirmation on every submit.
  const summaryRows = steps.map((st, i) => `            <div class="sum-row"><span>${escapeHtml(st.label ?? `Langkah ${i + 1}`)}</span><strong id="sum-step-${i}">—</strong></div>`).join('\n');
  const rulesHtml = booking.summaryNote ? '' : `
          <ul>
${rules || `            <li>${TODO('booking rules')}</li>`}
          </ul>`;
  const asideHtml = `
        <aside class="order-aside" aria-label="Ringkasan booking">
          <div class="summary summary-dark${ctx.rv()}" id="summary" aria-label="Ringkasan booking">
            <h3>Ringkasan booking</h3>
${summaryRows}
            ${hasServiceStep ? `<div class="sum-total"><span>Total bayar di tempat</span><strong id="sum-total">Rp0</strong></div>` : ''}
            <div class="meter-wrap">
              <p class="meter-label" id="meter-label">0 dari ${steps.length} data terisi</p>
              <div class="meter" aria-hidden="true"><i id="meter-fill"></i></div>
            </div>
            ${booking.summaryNote ? `<p class="sum-note">${escapeHtml(booking.summaryNote)}</p>` : ''}
          </div>
          <div class="mini-hours" aria-label="Jam buka singkat">
${miniHours || `            <div class="row"><span>TODO: jam buka singkat</span></div>`}
          </div>${rulesHtml ? `
          <div class="rules">${rulesHtml}
          </div>` : ''}
        </aside>`;
  return `  <!-- BOOKING -->
  <section class="order" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="order-grid generic">
        <form class="booking${ctx.rv()}" id="bookingForm" novalidate>
          <div class="error-panel" id="errorPanel" tabindex="-1" hidden>
            <h3>Belum lengkap</h3>
            <ul id="errorList"></ul>
          </div>
          <div class="confirm-panel" id="konfirmasi" tabindex="-1" hidden>
            <h3 id="confirmTitle">Booking tercatat (demo)</h3>
            <p id="confirmText"></p>
            <p class="demo-note">${escapeHtml(booking.demoNote ?? 'Ini demo — tidak ada data yang dikirim atau disimpan di mana pun.')}</p>
          </div>
${stepFieldHtml}
          <button class="submit${waNumber ? ' wa' : ''}" type="submit">${escapeHtml(submitLabel)}</button>
          ${waNumber ? `<p class="demo-note">Tombol di atas membuka WhatsApp ke nomor ${escapeHtml(booking.waDisplay ?? booking.demoNumber ?? '')} dengan pesan yang sudah terisi.${typeof booking.paymentNote === 'string' && booking.paymentNote.length > 0 ? ` ${escapeHtml(booking.paymentNote)}` : ''}</p>` : `<p class="demo-note">Form demo — tidak ada data yang dikirim atau disimpan.</p>`}
        </form>${asideHtml}
      </div>
    </div>
  </section>`;
}

/**
 * Fase 7A — collect every resource this contract NEEDS, from four sources:
 * (1) the `requiresResources` of every pattern the contract uses
 * (contract.patterns + motion.patterns, read from data/patterns/);
 * (2) the contract's motion settings (library gsap -> gsap + scrolltrigger;
 * lenis.enabled -> lenis); (3) the contract's explicit `resources`
 * declarations; (4) a declared font dependency (-> google-fonts).
 * Every required slug is validated against the registry: unknown or not
 * license-verified THROWS (the build fails — never silently load an
 * unverified library). Runtime resources with `artifacts` resolve to
 * <script src> tags: the declared CDN URL when the contract declares it
 * in external.dependencies (kind js), otherwise the local vendor copy
 * `vendor/<file>` — but ONLY when that file actually exists in the repo
 * (a missing vendor file is warned about and NOT emitted, so the page
 * never references a file that does not exist). Returns
 * { required: [slugs], via: {slug: source}, warnings, vendorTags,
 *   vendorFiles, missingVendor }. vendorFiles is for `ades build` to copy
 * into the output dir. When a dir is not supplied the corresponding source
 * is skipped with a warning (a bare compileContract(contract, content)
 * keeps working exactly as before).
 */
function loadRegistry(resourcesDir) {
  if (!resourcesDir || !existsSync(resourcesDir)) return null;
  const registry = new Map();
  for (const f of readdirSync(resourcesDir)) {
    if (!f.endsWith('.json')) continue;
    try { registry.set(f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(resourcesDir, f), 'utf8'))); } catch { /* unreadable record -> unknown below */ }
  }
  return registry;
}

function loadPatternRequires(patternsDir) {
  if (!patternsDir || !existsSync(patternsDir)) return null;
  const map = new Map();
  for (const f of readdirSync(patternsDir)) {
    if (!f.endsWith('.json')) continue;
    try {
      const rec = JSON.parse(readFileSync(join(patternsDir, f), 'utf8'));
      map.set(f.replace(/\.json$/, ''), Array.isArray(rec.requiresResources) ? rec.requiresResources : []);
    } catch { /* unreadable pattern -> no requirements below */ }
  }
  return map;
}

// Load order for vendor <script> tags: GSAP first (ScrollTrigger registers
// against window.gsap at load), then ScrollTrigger, then the rest sorted.
const VENDOR_LOAD_ORDER = ['gsap', 'scrolltrigger', 'lenis'];
function sortVendorSlugs(slugs) {
  return [...slugs].sort((a, b) => {
    const ia = VENDOR_LOAD_ORDER.indexOf(a);
    const ib = VENDOR_LOAD_ORDER.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function collectRequiredResources(contract, { patternsDir, resourcesDir } = {}) {
  const warnings = [];
  const required = new Map(); // slug -> via (first source wins, for the report)
  const need = (slug, via) => { if (!required.has(slug)) required.set(slug, via); };
  // (1) Patterns used by the contract.
  const patternNames = [
    ...((contract.patterns ?? []).map((p) => p?.pattern ?? p)),
    ...((contract.motion?.patterns ?? []).map((p) => p?.pattern ?? p)),
  ].filter((n) => typeof n === 'string' && n.length > 0);
  const patternReqs = loadPatternRequires(patternsDir);
  if (patternReqs) {
    for (const name of [...new Set(patternNames)]) {
      const reqs = patternReqs.get(name);
      if (reqs === undefined) continue; // unknown pattern: the validator owns that check
      for (const slug of reqs) need(slug, `pattern "${name}"`);
    }
  } else {
    warnings.push('pattern→resource requirements not checked: data/patterns/ not found (pass options.patternsDir)');
  }
  // (2) Motion settings imply their runtime.
  if (contract.motion?.library === 'gsap') {
    need('gsap', 'motion.library "gsap"');
    need('scrolltrigger', 'motion.library "gsap"');
  }
  if (contract.motion?.lenis?.enabled === true) need('lenis', 'motion.lenis.enabled');
  // (3) Explicit declarations.
  for (const r of (Array.isArray(contract.resources) ? contract.resources : [])) {
    if (typeof r?.resource === 'string') need(r.resource, 'contract.resources (declared)');
  }
  // (4) A declared font dependency implies google-fonts.
  const fontDeps = (contract.external?.dependencies ?? []).filter((d) => d?.kind === 'font' && typeof d?.url === 'string');
  if (fontDeps.length > 0) need('google-fonts', 'external font dependency');
  // A pattern that needs google-fonts without any declared font dependency
  // renders in fallback fonts — warn, do not fail (the font choice is the
  // operator's; the pattern binding only says the design needs the fonts).
  const gfVia = required.get('google-fonts');
  if (gfVia && gfVia.startsWith('pattern') && fontDeps.length === 0) {
    warnings.push(`google-fonts is required (${gfVia}) but the contract declares no font dependency — display type renders in fallback fonts`);
  }
  const vendorTags = []; // [{ url, resource }] — emitted <script src> tags
  const cssTags = []; // [{ url, resource }] — emitted <link rel="stylesheet"> tags (Fase 10: kind 'css')
  const vendorFiles = []; // [{ resource, file, src, dest }] — for `ades build` to copy
  const missingVendor = [];
  const registry = loadRegistry(resourcesDir);
  if (!registry) {
    warnings.push('resource requirements not validated: data/resources/ not found (pass options.resourcesDir)');
    return { required: [...required.keys()], via: Object.fromEntries(required), warnings, vendorTags, cssTags, vendorFiles, missingVendor };
  }
  const repoRoot = resolve(resourcesDir, '..', '..');
  for (const slug of sortVendorSlugs([...required.keys()])) {
    const rec = registry.get(slug);
    if (!rec) throw new Error(`ades: required resource "${slug}" (via ${required.get(slug)}) is not in data/resources/ — add a verified record first, or drop what needs it`);
    if (rec.status !== 'verified') throw new Error(`ades: required resource "${slug}" (via ${required.get(slug)}) has status "${rec.status}" (license not verified) — verify its license before building with it`);
    for (const a of (Array.isArray(rec.artifacts) ? rec.artifacts : [])) {
      // Fase 8: kind "esm" (e.g. three.module.js) is vendored like a js
      // artifact but NEVER emitted as a classic <script src> tag — an ES
      // module loaded that way is a syntax error. The WebGL renderer
      // imports it with dynamic import() instead (see webglScript).
      // Fase 10: kind "css" is vendored the same way and emitted as a
      // <link rel="stylesheet"> (see cssVendorLinks) — needed for the
      // PhotoSwipe stylesheet (photoswipe.css).
      if ((a?.kind !== 'js' && a?.kind !== 'esm' && a?.kind !== 'css') || typeof a?.file !== 'string') continue;
      const cdnDep = (contract.external?.dependencies ?? []).find((d) => d?.kind === (a.kind === 'css' ? 'css' : 'js') && d?.url === a.cdn);
      if (cdnDep) {
        if (a.kind === 'js') vendorTags.push({ url: a.cdn, resource: slug });
        else if (a.kind === 'css') cssTags.push({ url: a.cdn, resource: slug });
        continue;
      }
      const src = a.repoPath ? join(repoRoot, a.repoPath) : '';
      if (a.repoPath && existsSync(src)) {
        if (a.kind === 'js') vendorTags.push({ url: `vendor/${a.file}`, resource: slug });
        else if (a.kind === 'css') cssTags.push({ url: `vendor/${a.file}`, resource: slug });
        vendorFiles.push({ resource: slug, file: a.file, src, dest: `vendor/${a.file}` });
      } else {
        missingVendor.push({ resource: slug, file: a.file, expected: a.repoPath ?? '(no repoPath in record)' });
        warnings.push(`resource "${slug}" is required (via ${required.get(slug)}) but its vendor file is not staged in the repo (${a.repoPath ?? 'no repoPath in record'}) — no <script> emitted for it; stage the file (binary: upload via GitHub web) or drop what needs it`);
      }
    }
  }
  return { required: [...required.keys()], via: Object.fromEntries(required), warnings, vendorTags, cssTags, vendorFiles, missingVendor };
}

/** Fase 6A: resolve contract.resources against the registry.
 * Returns { html (footer credit block, '' when nothing creditable),
 * warnings, placeholders, used: [slugs credited] }. Unverified or unknown
 * resources are never credited — they become warnings + TODOs. */
function resolveResources(contract, resourcesDir) {
  const declared = Array.isArray(contract.resources) ? contract.resources : [];
  if (declared.length === 0) return { html: '', warnings: [], placeholders: [], used: [] };
  const registry = loadRegistry(resourcesDir) ?? new Map();
  const warnings = [];
  const placeholders = [];
  const items = [];
  const used = [];
  for (const r of declared) {
    const rec = registry.get(r?.resource);
    if (!rec) {
      warnings.push(`resources: "${r?.resource}" not found in data/resources/ — no credit emitted`);
      placeholders.push(`resource "${r?.resource}" is not in the registry (declare it in data/resources/ first, or drop it from the contract)`);
      continue;
    }
    if (rec.status !== 'verified') {
      warnings.push(`resources: "${r?.resource}" has status "${rec.status}" (license not verified) — no credit emitted`);
      placeholders.push(`resource "${r?.resource}" is not license-verified (status ${rec.status}) — verify its license before declaring it`);
      continue;
    }
    used.push(r.resource);
    items.push(`${escapeHtml(rec.displayName ?? r.resource)} (${escapeHtml(rec.license ?? 'license unknown')})`);
  }
  if (items.length === 0) return { html: '', warnings, placeholders, used };
  return {
    html: `        <p class="built-with">Dibangun dengan: ${items.join('; ')}.</p>`,
    warnings,
    placeholders,
    used,
  };
}

function renderFooter(ctx, section) {
  const { contract, content } = ctx;
  const footer = content.footer ?? {};
  const cols = (footer.cols ?? []).map((col) => `      <div>
        <h3${col.title === (content.business?.shortName ?? content.business?.name) ? ' translate="no"' : ''}>${escapeHtml(col.title)}</h3>
        ${col.html ?? `<ul>
${(col.items ?? []).map((i) => `          <li>${escapeHtml(i)}</li>`).join('\n')}
        </ul>`}
      </div>`).join('\n');
  const credits = footer.credits ?? (() => {
    const lines = (contract.imagery ?? []).map((im) => `${escapeHtml(im.source)} — ${escapeHtml(im.rights)}`).join('<br>');
    return `<p>Foto di situs ini adalah foto berlisensi yang dipakai sebagai ilustrasi — <b>bukan foto ${escapeHtml(content.business?.name ?? '')}</b>. ${lines}</p>
      <p>ADES v${contract.schemaVersion} — Demo, bukan situs nyata. Tidak ada data yang dikirim atau disimpan.</p>`;
  })();
  return `  <footer>
    <div class="wrap">
      <div class="cols">
${cols || `      <div><h3>${escapeHtml(content.business?.name ?? '')}</h3>${TODO('footer columns')}</div>`}
      </div>
      <div class="credits">
        ${credits}
${ctx.builtWith ?? ''}
      </div>
    </div>
  </footer>`;
}


// ------------------------------------------------- Fase 14 new renderers ---
// Alternative forms for price / process / hours / proof (C-21, §2) —
// registered in LAYOUT_RENDERERS alongside the historic renderers.

/** Price as a ledger grouped by system (§2 ★, pattern
 * service-price-ledger-by-system): rows + prices with dotted leaders,
 * no cards, no giant numerals. Data: content.services.groups. */
function renderPriceLedger(ctx, section) {
  const { content, contract } = ctx;
  const groups = content.services?.groups ?? [];
  if (groups.length === 0) ctx.placeholders.push(`price ledger rows for "${section.name}" (services are in the brief/content pack, not in contract v2.7)`);
  const groupsHtml = groups.map((g) => {
    const rows = (g.items ?? []).map((it) => `          <div class="ledger-row${ctx.rv()}">
            <span class="ledger-name">${escapeHtml(it.name)}</span>${it.desc ? `<span class="ledger-desc">${escapeHtml(it.desc)}</span>` : ''}
            <span class="ledger-dots" aria-hidden="true"></span>
            <span class="ledger-price">${escapeHtml(it.price)}</span>
          </div>`).join('\n');
    return `      <div class="ledger-group">
        <h3>${escapeHtml(g.title)}</h3>
${rows}
      </div>`;
  }).join('\n');
  return `  <!-- ${section.name.toUpperCase()}: price ledger by system -->
  <section class="ledger" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
${groupsHtml || `      ${TODO(`price ledger rows for "${section.name}"`)}`}
      <a class="btn" href="${ctx.orderHref}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking')}</a>
    </div>
  </section>`;
}

/** Process as a horizontal ledger (C-21 alternative to photo-led steps /
 * sticky scrollytelling): the steps in one scrollable row, numbered. */
function renderProcessLedger(ctx, section) {
  const { content } = ctx;
  const items = content.steps?.items ?? [];
  if (items.length === 0) ctx.placeholders.push(`step titles/bodies for "${section.name}" (not specified by contract v2.7)`);
  const stepsHtml = items.map((st, i) => `          <li class="pstep${ctx.rv()}">
            <div class="pstep-num">${String(i + 1).padStart(2, '0')}</div>
            <h3>${escapeHtml(st.title)}</h3>
            <p>${escapeHtml(st.body)}</p>
          </li>`).join('\n');
  return `  <!-- ${section.name.toUpperCase()}: horizontal process ledger -->
  <section class="process" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <ol class="process-ledger" tabindex="0" aria-label="Cara kerja, geser horizontal untuk melihat semua langkah">
${stepsHtml || `        <li>${TODO(`steps for "${section.name}"`)}</li>`}
      </ol>
    </div>
  </section>`;
}

/** Hours as a statement (C-21 alternative to the timetable): the opening
 * hours as one large typographic statement + address, no row table. */
function renderHoursStatement(ctx, section) {
  const { content, contract } = ctx;
  const hours = content.hours ?? {};
  const rows = hours.rows ?? [];
  if (rows.length === 0) ctx.placeholders.push(`hours statement for "${section.name}" (hours are in the brief/content pack, not in contract v2.7)`);
  const statement = rows.length > 0
    ? rows.map((r) => `${r.day} ${r.time}`).join(' · ')
    : '';
  const address = hours.address ?? {};
  return `  <!-- ${section.name.toUpperCase()}: hours as a statement -->
  <section class="hours-statement" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      ${statement ? `<p class="big-statement">${escapeHtml(statement)}</p>` : TODO(`hours statement for "${section.name}"`)}
      <p class="address">${escapeHtml(address.big ?? content.business?.address ?? '')}</p>
      <a class="btn" href="${ctx.orderHref}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking')}</a>
    </div>
  </section>`;
}

/** Proof as a ledger (generic ledger variant): attributed numbers or the
 * proof strip as ledger rows — stat on the left, source on the right. */
function renderProofLedger(ctx, section) {
  const { content } = ctx;
  const nums = Array.isArray(content.proofNumbers) ? content.proofNumbers : [];
  const strip = Array.isArray(content.proofStrip) ? content.proofStrip : [];
  // Fase 16: proofStrip (tampilan kurasi — angka kunci yang dipilih
  // kontrak) didahulukan; proofNumbers adalah catatan audit lengkap
  // (angka + sumber) yang tetap tersimpan di content pack, bukan daftar
  // tampil. Dulu proofNumbers didahulukan sehingga Bukti Angka v10
  // menampilkan 9 baris padahal desainnya 4 (kini 3) — satu rumah per
  // fakta, bukan seluruh arsip audit di halaman.
  const all = strip.length > 0
    ? strip.map((p) => ({ stat: p.stat ?? '', label: p.label ?? '' }))
    : nums.map((n) => ({ stat: n.text ?? '', label: n.source ?? '' }));
  if (all.length === 0) ctx.placeholders.push(`proof ledger rows for "${section.name}" (no proofNumbers or proofStrip in the content pack)`);
  const rowsHtml = all.map((r) => `          <div class="ledger-row${ctx.rv()}">
            <span class="ledger-name">${escapeHtml(r.stat)}</span>
            <span class="ledger-dots" aria-hidden="true"></span>
            <span class="ledger-price">${escapeHtml(r.label)}</span>
          </div>`).join('\n');
  return `  <!-- ${section.name.toUpperCase()}: proof ledger -->
  <section class="ledger" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
${rowsHtml || `      ${TODO(`proof ledger rows for "${section.name}"`)}`}
    </div>
  </section>`;
}

/** Hero photo human moment (§2 ★): the hero's subject is a real human
 * moment, not a product panel — full-height photo with the copy laid
 * over its lower third. Uses the contract hero (H1/CTAs) like the other
 * hero framings; registered as a section pattern. */
function renderHeroPhotoHumanMoment(ctx, section) {
  const { pin } = heroMarkers(ctx);
  return `  <!-- ${section.name.toUpperCase()}: hero-photo-human-moment -->
  <section class="hero hero-framing-immersive-image human-moment" aria-labelledby="${sectionId(section)}-title"${pin}>
${heroPhotoFigure(ctx)}
    <div class="wrap">
${heroKickerHtml(ctx)}
${heroH1Html(ctx, `${sectionId(section)}-title`)}
${heroSubHtml(ctx)}
${heroCtaHtml(ctx)}
    </div>
  </section>`;
}
/**
 * Generic ledger (Fase 14 v9): a section whose rows come from one content
 * list — section.contentKey names the list, each item { title, body, stat? }.
 * The row is name + dotted leader + stat; the body sits under the row as
 * ledger-desc. A section without contentKey (or with an empty list) renders
 * an honest TODO, never invented rows.
 */
function renderLedger(ctx, section) {
  const key = section.contentKey ?? '';
  const items = Array.isArray(ctx.content?.[key]) ? ctx.content[key] : [];
  if (items.length === 0) ctx.placeholders.push(`ledger rows for "${section.name}" (content.${key || '?'} is empty or section.contentKey is not declared)`);
  const rowsHtml = items.map((it) => {
    const stat = it.stat ? `<span class="ledger-price">${escapeHtml(it.stat)}</span>` : '';
    const dots = it.stat ? '<span class="ledger-dots" aria-hidden="true"></span>' : '';
    return `          <div class="ledger-item${ctx.rv()}">
            <div class="ledger-row">
              <span class="ledger-name">${escapeHtml(it.title ?? '')}</span>${dots}${stat}
            </div>
            ${it.body ? `<p class="ledger-desc">${escapeHtml(it.body)}</p>` : ''}
          </div>`;
  }).join('\n');
  return `  <!-- ${section.name.toUpperCase()}: ledger -->
  <section class="ledger" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
${rowsHtml || `      ${TODO(`ledger rows for "${section.name}"`)}`}
    </div>
  </section>`;
}
// Fase 14 (C-06): renderGeneric is DELETED. A layoutPattern without a
// renderer is a false claim ("mendeklarasikan polanya tanpa renderer
// adalah klaim palsu") — compileContract THROWS for it instead of
// emitting a TODO shell.

// ------------------------------------------------- Fase 14 result checks ---
// QA_MAP §6: the L1–L9/M1–M8 learnings as RESULT checks (R-*). All are
// WARNINGS, never errors — except R-LAZY and R-ACCESS, which are HARD and
// throw. Each check cites its source; no check exists without one.
// The hard-gate versions of L1–L9/M1–M8 are DELETED (C-15/C-16/C-17/C-18).

const ID_DAYS = { senin: 'Mo', selasa: 'Tu', rabu: 'We', kamis: 'Th', jumat: 'Fr', sabtu: 'Sa', minggu: 'Su' };

/** Rendered kind of a section: card-grid splits by its declared card kind. */
function sectionKind(section, content) {
  if (section.layoutPattern !== 'card-grid') return section.layoutPattern;
  return `card-grid:${cardKindOf(section, content)}`;
}

// R-HERO (S5, S10): within the first 5 seconds the hero must say what
// this is, who it is for, and what is asked — at build time: an H1 and a
// primary CTA must exist.
function checkRHero(contract, warnings) {
  const h = contract.hero ?? {};
  if (!Array.isArray(h.h1Lines) || h.h1Lines.length === 0) {
    warnings.push('R-HERO (S5/S10): hero has no H1 lines — the hero cannot say what this is and who it is for');
  }
  if (!h.primaryCTA?.destination || !h.primaryCTA?.label) {
    warnings.push('R-HERO (S5/S10): hero has no primary CTA — the hero asks nothing of the visitor');
  }
}

// Fase 18 (D6 capacity, rec #8): the compiler READS
// data/motion-policy.json when it can find it (next to patternsDir)
// and warns when the contract's declared motion tokens disagree with
// the canon — it does NOT hard-fail: fixtures and older contracts
// legitimately declare 900/700/0ms, and a hard gate here would break
// builds that are otherwise valid. The hard gate stays in qa-motion
// M15; this warning is the compile-time enforcement that the policy
// file is actually consulted. A missing/unreadable policy file is
// skipped silently (the file is optional for ad-hoc builds); the
// check result is recorded in the build report as motionPolicyChecked.
export function checkMotionPolicy(contract, warnings, options = {}) {
  const patternsDir = options.patternsDir ?? null;
  const candidates = [];
  if (patternsDir) candidates.push(join(dirname(patternsDir), 'motion-policy.json'));
  if (options.motionPolicyPath) candidates.push(options.motionPolicyPath);
  candidates.push(join(process.cwd(), 'data', 'motion-policy.json'));
  let policy = null;
  let policyPath = null;
  for (const cand of candidates) {
    try {
      if (existsSync(cand)) {
        policy = JSON.parse(readFileSync(cand, 'utf8'));
        policyPath = cand;
        break;
      }
    } catch { /* unreadable — try the next candidate */ }
  }
  if (!policy) return { checked: false, policyPath: null, mismatches: [] };
  const canon = policy.gsapTokens ?? {};
  const motion = contract.motion ?? {};
  const mismatches = [];
  if (typeof motion.heroLoadInMs === 'number' && typeof canon.heroLoadInMs === 'number'
    && motion.heroLoadInMs !== canon.heroLoadInMs) {
    mismatches.push(`motion.heroLoadInMs ${motion.heroLoadInMs}ms ≠ kanon ${canon.heroLoadInMs}ms (data/motion-policy.json gsapTokens)`);
  }
  const heroEase = motion.heroIntro?.ease ?? motion.heroLoadInEase ?? null;
  if (typeof heroEase === 'string' && typeof canon.heroLoadInEase === 'string' && heroEase !== canon.heroLoadInEase) {
    mismatches.push(`hero load-in ease "${heroEase}" ≠ kanon "${canon.heroLoadInEase}"`);
  }
  for (const m of mismatches) {
    warnings.push(`MOTION-POLICY: ${m} — peringatan compile-time (bukan hard-fail; hard gate di qa-motion M15)`);
  }
  return { checked: true, policyPath, mismatches };
}

// R-ORDER (S7, S8, L1): the section order follows the buyer flow, judged
// from each section's PURPOSE (not its name or rigid position): proof
// before price, and the closing CTA band as the last content section.
function checkROrder(sections, content, warnings) {
  const ctaIdx = sections.map((s) => s.layoutPattern).lastIndexOf('cta-band');
  if (ctaIdx >= 0) {
    const after = sections.slice(ctaIdx + 1)
      .filter((s) => !(s.layoutPattern === 'single-column' && /footer/i.test(s.name ?? '')))
      .map((s) => s.name);
    if (after.length > 0) {
      warnings.push(`R-ORDER (L1/S7): sections after the closing CTA band: ${after.join(', ')} — the close should be the visitor's last impression; move provenance/reference material before it or into the footer`);
    }
  }
  const stageOf = (s) => {
    if (s.layoutPattern === 'hero') return null; // the hero states the
    // promise (and may mention price) — it is not a price section.
    if (['gallery', 'testimonials', 'case-study', 'reference-grid', 'proof-strip'].includes(s.layoutPattern)) return 'proof';
    const text = `${s.purpose ?? ''} ${s.name ?? ''}`;
    if (/bukti|proof|testimoni|studi kasus|dibangun dengan/i.test(text)) return 'proof';
    if (/harga|price|paket|biaya|layanan/i.test(text)) return 'price';
    return null;
  };
  const proofIdx = sections.findIndex((s) => stageOf(s) === 'proof');
  const priceIdx = sections.findIndex((s) => stageOf(s) === 'price');
  if (proofIdx >= 0 && priceIdx >= 0 && priceIdx < proofIdx) {
    warnings.push(`R-ORDER (S7/S8): price ("${sections[priceIdx].name}") comes before any proof ("${sections[proofIdx].name}") — evidence should precede the ask`);
  }
}

// L8 is DELETED as a hard rule (Fase 14 C-15): two sections sharing a
// rendered kind is a DIAGNOSTIC ("deliberate?"), not a warning that
// forces variation.
function checkKindDuplicates(sections, content, diagnostics) {
  const seen = new Map();
  for (const s of sections) {
    if (s.layoutPattern === 'single-column' && /footer/i.test(s.name ?? '')) continue;
    const kind = sectionKind(s, content);
    if (seen.has(kind)) {
      diagnostics.push(`diagnostic (L8): sections "${seen.get(kind)}" and "${s.name}" share the rendered kind "${kind}" — deliberate?`);
    } else seen.set(kind, s.name);
  }
}

// R-H1 (L3): the H1 emphasis must be VISIBLE — a highlighted/action line
// must differ from the plain lines by contrast (>= 1.25). Any means
// counts (colour, size, rule); this check only measures colour contrast
// between the declared tones.
function checkRH1(contract, warnings) {
  const hero = contract.hero ?? {};
  const lines = Array.isArray(hero.h1Lines) ? hero.h1Lines : [];
  if (lines.length < 2) return;
  if (hero.framing === 'monument-wordmark') return;
  const theme = themeFor(contract);
  const toneColor = (tone) => (tone === 'highlight'
    ? (hero.highlightColor ?? theme.signal)
    : tone === 'action' ? theme.signalOnDark : theme.onDark);
  const tones = lines.map((l, i) => h1LineTone(hero, i, l));
  const distinct = [...new Set(tones.filter((t) => t !== 'plain'))];
  if (distinct.length === 0) {
    warnings.push('R-H1 (L3): no H1 line carries an emphasis tone (hero.h1Lines[].tone: highlight/action) — the H1 has no visible emphasis');
    return;
  }
  for (const t of distinct) {
    const r = contrastRatio(toneColor(t), toneColor('plain'));
    if (r !== null && r < 1.25) {
      warnings.push(`R-H1 (L3): H1 tone "${t}" (${toneColor(t)}) is indistinguishable from the plain line colour ${toneColor('plain')} (contrast ${r.toFixed(2)}:1 < 1.25) — the emphasis will not read as emphasis`);
    }
  }
}

// R-PEOPLE (L4, S2): a site that sells a named-person service must SHOW
// the person (a cardKind 'person' section), not just name them in the form.
function checkRPeople(contract, content, warnings) {
  if (!Array.isArray(content.barbers) || content.barbers.length === 0) return;
  const shown = (contract.sections ?? []).some((s) => cardKindOf(s, content) === 'person');
  if (!shown) {
    warnings.push(`R-PEOPLE (L4): content.barbers names ${content.barbers.length} people but no section shows them (sections[].cardKind "person") — the visitor cannot choose a person before the form`);
  }
}

// L7 kept as a warning (C-17): wordmark fill contrast. The wordmark is
// decorative (aria-hidden) and the text H1 stays in the DOM.
function checkWordmarkContrast(contract, warnings) {
  if (contract.hero?.framing !== 'monument-wordmark') return;
  const theme = themeFor(contract);
  const wm = contract.hero?.wordmark ?? {};
  const fillHex = wm.fill ?? contract.hero?.highlightColor ?? theme.signal;
  const opacity = typeof wm.fillOpacity === 'number' ? wm.fillOpacity : 0.22;
  const hl = parseHex(fillHex);
  const bg = parseHex(theme.dark);
  if (!hl || !bg) return;
  const comp = '#' + ['r', 'g', 'b'].map((c) => Math.round(opacity * hl[c] + (1 - opacity) * bg[c]).toString(16).padStart(2, '0')).join('');
  const r = contrastRatio(comp, theme.dark);
  if (r !== null && r < 3) {
    warnings.push(`monument wordmark fill ${comp} (fill at ${opacity} over ${theme.dark}) is ${r.toFixed(2)}:1 — decorative only (aria-hidden); keep the text H1 in the DOM and do not rely on the wordmark for legibility`);
  }
}

// M1 as a declaration (C-16): proof.placement { withinSectionsAfterHero }
// — verified ONLY when declared; undeclared, no warning.
function checkProofPlacement(contract, sections, warnings) {
  const placement = contract.proof?.placement;
  if (!placement) return;
  const within = placement.withinSectionsAfterHero ?? 2;
  const PROOF = new Set(['reference-grid', 'gallery', 'proof-strip']);
  const idx = sections.findIndex((s, i) => i > 0 && (PROOF.has(s.layoutPattern) || /bukti|proof/i.test(s.name ?? '')));
  if (idx < 0 || idx > within) {
    warnings.push(`proof.placement: no proof element within the first ${within} sections after the hero (declared proof.placement) — evidence waits too long`);
  }
}

// R-PROOF (S1–S3, T1–T2, T7, M1–M2, M5): at least ONE checkable proof
// type at a decision point — named testimonial, attributed number,
// gallery, or case study. M2 folded in: each "why" card must attach a
// checkable number.
function checkRProof(contract, content, warnings) {
  const hasTesti = (content.testimonials ?? []).length > 0;
  const hasNumbers = (content.proofNumbers ?? []).some((n) => n.text && n.source);
  const hasGallery = (contract.imagery ?? []).some((im) => im.role === 'proof' || im.role === 'supporting') || (content.gallery?.figures ?? []).length > 0;
  const hasCases = (content.caseStudies ?? []).length > 0;
  if (!hasTesti && !hasNumbers && !hasGallery && !hasCases) {
    warnings.push('R-PROOF (S1–S3/T1–T2): no checkable proof anywhere on the page (named testimonial, attributed number, gallery, or case study) — at least one kind must exist at a decision point');
  }
  const cards = Array.isArray(content.kenapa) ? content.kenapa : [];
  const unproven = cards.filter((c) => !(/\d/.test(String(c.stat ?? '')) || /\d/.test(String(c.body ?? '')))).map((c) => c.title ?? '(tanpa judul)');
  if (unproven.length > 0) {
    warnings.push(`R-PROOF (M2): cards without an attached checkable number: ${unproven.join(', ')} — attach an auditable stat to each claim (proof-attached-to-claim)`);
  }
}

// M3 kept (C-16 folds it into R-NOTESTI/R-PEOPLE): testimonials without
// full attribution must not be used. Zero named testimonials is an INFO
// diagnostic (trust rests on internal proof only), not a warning.
function checkTestimonialAttribution(contract, content, warnings, diagnostics) {
  const t = Array.isArray(content.testimonials) ? content.testimonials : [];
  const bad = t.filter((x) => !(x.name && x.role && x.org && x.outcome)).map((x) => x.name ?? '(tanpa nama)');
  if (bad.length > 0) {
    warnings.push(`R-NOTESTI (M3): testimonials without full attribution (name + role + org + outcome): ${bad.join(', ')} — drop them; an unattributed quote damages trust (named-testimonial-only)`);
  }
  if (t.length === 0) {
    diagnostics.push('R-NOTESTI (T1/M3) info: no named testimonials on this page — trust rests on internal proof only (QA numbers, live screenshots, stack wall); do not invent testimonials to fill the slot');
  }
  const examples = t.filter((x) => x.example === true);
  if (examples.length > 0) {
    warnings.push(`${examples.length} testimonial(s) are labelled examples (fictional illustrations, "Contoh" badge on the page) — never present them as real clients: ${examples.map((x) => x.name).join(', ')}`);
  }
  const cases = Array.isArray(content.caseStudies) ? content.caseStudies : [];
  const caseExamples = cases.filter((x) => x.example === true);
  if (caseExamples.length > 0) {
    warnings.push(`${caseExamples.length} case studie(s) are labelled examples (fictional illustrations, "Studi kasus contoh" badge on the page) — never present them as real clients: ${caseExamples.map((x) => x.name).join(', ')}`);
  }
}

// R-RISK (T3, M4): an explicit, operational risk reversal in copy —
// read from purpose/copy, NOT from a hardcoded phrase dictionary (the
// old M4 Indonesian regex is deleted, C-16). The stems below are generic
// risk-reversal CONCEPTS; move them to data/objection-phrases.json when
// that file exists (outside the scope of this file).
function checkRRisk(contract, content, warnings) {
  const rr = String(content.riskReversal ?? '');
  const hay = [rr, ...((contract.sections ?? []).map((s) => `${s.name ?? ''} ${s.sub ?? ''} ${s.purpose ?? ''}`)), String(content.ctaBand?.tagline ?? '')].join(' ');
  const has = /gratis|free|garansi|guarantee|uang kembali|money-back|batal|revisi|revision|kontrak dulu|tanpa kartu|migrasi gratis/i.test(hay);
  if (!rr || !has) {
    warnings.push('R-RISK (T3/M4): no explicit operational risk reversal in copy — state one concretely (free consultation, contract-before-build, revisions included, money-back, cancel anytime) instead of a slogan (contract-first-risk-reversal)');
  }
}

// R-ATTR (T2/T8, M5): big numeric claims must carry attribution. A claim
// counts as attributed when its text appears in content.proofNumbers
// with a non-empty source.
function checkRAttr(contract, content, warnings) {
  const nums = Array.isArray(content.proofNumbers) ? content.proofNumbers : [];
  const attributed = new Set(nums.filter((n) => n.text && n.source).map((n) => String(n.text)));
  const hay = [...(contract.hero?.heroFacts ?? []), ...((content.kenapa ?? []).map((c) => String(c.stat ?? '')))];
  const BIG = /(\d{2,}%|\d[\d.,]*\s*(juta|ribu|M\b|B\b|T\b)|Rp[\d.]{4,}|\d+(\.\d+)?\s*(ms|dtk|detik)\b)/;
  const unattributed = hay.filter((s) => BIG.test(String(s)) && ![...attributed].some((a) => String(s).includes(a)));
  if (unattributed.length > 0) {
    warnings.push(`R-ATTR (T2/T8/M5): numeric claims without attribution: ${unattributed.map((s) => `"${String(s).replace(/<[^>]+>/g, '').slice(0, 60)}"`).join(', ')} — add each to content.proofNumbers with its source (auditable-numbers)`);
  }
}

// M6 as a declaration (C-16): hero.dualCTA — verified ONLY when the
// contract declares dualCTA: true; undeclared, no warning.
function checkDualHeroCTA(contract, warnings) {
  if (contract.hero?.dualCTA !== true) return;
  const h = contract.hero ?? {};
  if (!h.primaryCTA?.destination) warnings.push('hero.dualCTA is declared but the hero has no primary CTA — every hero needs one transaction CTA (dual-hero-cta)');
  if (!h.secondaryCTA?.destination) warnings.push('hero.dualCTA is declared but the hero has no secondary CTA — give hesitant visitors an educational exit (dual-hero-cta)');
}

// R-CLOSE (S6, M7): the closing echoes the process — verified ONLY when
// the contract declares closing.echoesProcess: true.
function checkRClose(contract, content, warnings) {
  if (contract.closing?.echoesProcess !== true) return;
  const steps = (content.steps?.items ?? []).map((s) => String(s.title ?? ''));
  if (steps.length === 0) return;
  const tag = String(content.ctaBand?.tagline ?? '');
  const echoed = steps.filter((t) => tag.toLowerCase().includes(t.toLowerCase().split(' ')[0]));
  if (echoed.length === 0) {
    warnings.push(`R-CLOSE (S6/M7): closing.echoesProcess is declared but the closing CTA band does not echo any process step (${steps.join(' → ')}) — restate the steps in the tagline so visitors leave with a concrete "start" (process-closing)`);
  }
}

// R-OBJECTION (S4, M8): a big objection (price/complexity/trust) is
// answered in copy outside the FAQ. Reads purpose/copy, not a phrase
// dictionary (the old M8 Indonesian regex is deleted, C-16); the stems
// below are generic objection TOPICS, not marketing phrases.
function checkRObjection(contract, content, warnings) {
  const TOPICS = [/harga|biaya|price|cost/i, /ribet|rumit|sulit|complex/i, /percaya|terpercaya|trust|aman|bukti|jamin/i, /gratis|free|revisi|garansi|tanpa.*kartu/i];
  const outsideFaq = (contract.sections ?? []).filter((s) => s.layoutPattern !== 'faq');
  const answered = outsideFaq.some((s) => TOPICS.some((re) => re.test(`${s.name ?? ''} ${s.sub ?? ''} ${s.purpose ?? ''} ${s.visualIdea ?? ''}`)));
  if (!answered) {
    warnings.push('R-OBJECTION (S4/M8): no section outside the FAQ answers an objection in its own copy — answer the big objections (price, complexity, trust) where the claim is made (objection-in-copy)');
  }
}

// R-LIMITS (T6): limits are acknowledged when they exist — e.g. no named
// staff, no testimonials yet. A page with no named testimonials and no
// recorded limitation note warns; a recorded note (proof omission reason
// or content.limits) satisfies it.
function checkRLimits(contract, content, warnings) {
  const hasNote = Boolean(contract.proof?.namedPeopleOmissionReason || content.limits || (Array.isArray(contract.limits) && contract.limits.length > 0));
  const noTesti = (content.testimonials ?? []).length === 0;
  if (noTesti && !hasNote) {
    warnings.push('R-LIMITS (T6): no named testimonials and no acknowledged limitation anywhere in the contract — record the limit (e.g. proof.namedPeopleOmissionReason or content.limits) instead of leaving the gap silent');
  }
}

// R-JSONLD (L9): structured data only for facts that exist; the schema
// type comes from the contract (business.schemaType, C-23).
function checkRJsonLd(contract, content, warnings) {
  const t = contract.business?.schemaType;
  if (!t) {
    warnings.push('R-JSONLD (L9): business.schemaType tidak dideklarasikan — memakai LocalBusiness (Fase 14 C-23)');
    return;
  }
  const KNOWN = new Set(['LocalBusiness', 'Organization', 'Product', 'Service', 'ProfessionalService', 'Place', 'WebSite']);
  if (!KNOWN.has(t)) warnings.push(`R-JSONLD (L9): business.schemaType "${t}" is not a recognised schema.org type — check the spelling`);
}

function perceivedHeroCount(heroHtml) {
  const clean = heroHtml.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const VOID = new Set(['img', 'br', 'hr', 'meta', 'link', 'input', 'source']);
  const MEDIA = new Set(['img', 'video', 'input', 'select', 'textarea', 'button']);
  const root = { tag: 'root', attrs: '', children: [], text: '', hidden: false, parent: null };
  const stack = [root];
  const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>|([^<]+)/g;
  let m;
  while ((m = tagRe.exec(clean)) !== null) {
    if (m[3] !== undefined) {
      if (m[3].trim().length > 0) stack[stack.length - 1].text += m[3];
      continue;
    }
    const closing = m[0].startsWith('</');
    const tag = m[1].toLowerCase();
    const attrs = m[2] ?? '';
    if (closing) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) { stack.length = i; break; }
      }
      continue;
    }
    const node = { tag, attrs, children: [], text: '', hidden: /(^|\s)hidden(\s|=|$)/.test(attrs), parent: stack[stack.length - 1] };
    stack[stack.length - 1].children.push(node);
    if (!VOID.has(tag) && !m[0].endsWith('/>')) stack.push(node);
  }
  const isHidden = (n) => {
    let p = n;
    while (p) {
      if (p.hidden) return true;
      if (/\bvisually-hidden\b/.test(p.attrs ?? '')) return true;
      if (/display\s*:\s*none/.test(p.attrs ?? '') || /visibility\s*:\s*hidden/.test(p.attrs ?? '')) return true;
      p = p.parent;
    }
    return false;
  };
  const hasText = (n) => n.text.trim().length > 0;
  const textAncestor = (n) => {
    let p = n.parent;
    while (p && p.tag !== 'root') {
      if (hasText(p) && !isHidden(p)) return true;
      p = p.parent;
    }
    return false;
  };
  let count = 0;
  const walk = (n) => {
    for (const c of n.children) {
      if (!isHidden(c)) {
        if (MEDIA.has(c.tag)) count += 1;
        else if (c.tag === 'svg' && !textAncestor(c)) count += 1;
        else if (hasText(c) && !textAncestor(c)) count += 1;
      }
      walk(c);
    }
  };
  walk(root);
  return count;
}

// R-FOCUS (L2, S1 Senja): ONE thing dominates the first impression of
// the hero — whichever element it is (wordmark, price, photo, H1).
// The threshold is relative (dominant-element competition + perceived
// count), NOT the old cap-15 element budget (C-18).
function checkRFocus(heroHtml, contract, warnings) {
  const n = perceivedHeroCount(heroHtml);
  const dominants = [];
  if (/hero-wordmark/.test(heroHtml)) dominants.push('wordmark');
  if (/hero-photo/.test(heroHtml) && /<img/.test(heroHtml)) dominants.push('foto');
  // Fase 24 (C-17): 'numeral' (hero-time) dihapus — numeral waktu hero
  // tidak lagi dirender, jadi tidak bisa menjadi elemen dominan.
  if (/hero-cta/.test(heroHtml)) dominants.push('cta');
  if (dominants.length >= 3 && n > 12) {
    warnings.push(`R-FOCUS (L2): ${dominants.join(', ')} bersaing sebagai elemen dominan hero (${n} elemen) — satu hal harus mendominasi kesan pertama`);
  } else if (n > 18) {
    warnings.push(`R-FOCUS (L2): hero renders ${n} perceived elements — the first impression is crowded; move the rest below the hero or into the proof strip`);
  }
}

// C-23 — schema type from the contract (business.schemaType);
// openingHours only when hours exist. Without a declared type the
// historic LocalBusiness is kept (with an R-JSONLD warning).
function jsonLdFor(content, contract) {
  const biz = content.business ?? {};
  if (!biz.name) return '';
  const hours = [];
  for (const r of content.hours?.rows ?? []) {
    if (r.closed) continue;
    const dayText = String(r.day ?? '').toLowerCase();
    const tm = /(\d{1,2})[.:](\d{2})\s*[–—-]\s*(\d{1,2})[.:](\d{2})/.exec(String(r.time ?? ''));
    if (!tm) continue;
    const span = `${tm[1].padStart(2, '0')}:${tm[2]}-${tm[3].padStart(2, '0')}:${tm[4]}`;
    let days = [];
    if (/setiap hari/.test(dayText)) days = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
    else {
      const order = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu'];
      const named = Object.keys(ID_DAYS).filter((d) => dayText.includes(d))
        .sort((a, b) => dayText.indexOf(a) - dayText.indexOf(b));
      if (named.length === 2) {
        const a = order.indexOf(named[0]);
        const b = order.indexOf(named[1]);
        if (a >= 0 && b >= 0) {
          for (let i = a; ; i = (i + 1) % 7) {
            days.push(ID_DAYS[order[i]]);
            if (i === b) break;
          }
        }
      } else if (named.length === 1) days = [ID_DAYS[named[0]]];
    }
    if (days.length === 0) continue;
    hours.push(`${days.join(',')} ${span}`);
  }
  const prices = (content.services?.flat ?? [])
    .map((s) => Number(String(s.price ?? '').replace(/[^0-9]/g, '')) || 0)
    .filter((n) => n > 0);
  const data = {
    '@context': 'https://schema.org',
    '@type': contract?.business?.schemaType ?? 'LocalBusiness',
    name: biz.name,
    ...(content.metaDescription ? { description: content.metaDescription } : {}),
    ...(biz.address || biz.city ? { address: [biz.address, biz.city].filter(Boolean).join(', ') } : {}),
    ...(hours.length > 0 ? { openingHours: hours } : {}),
    ...(prices.length > 0 ? { priceRange: Math.min(...prices) === Math.max(...prices) ? `Rp${Math.min(...prices)}` : `Rp${Math.min(...prices)} - Rp${Math.max(...prices)}` } : {}),
  };
  return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n</script>`;
}

// R-LAZY (L6, W11–W12) HARD: the hero image is eager and dimensioned
// (anti-CLS). A violation THROWS.
function checkRLazyHero(html) {
  const m = /<section class="hero[^"]*"[\s\S]*?<\/section>/.exec(html);
  if (!m) return;
  const img = /<img\b[^>]*>/.exec(m[0]);
  if (!img) return;
  const tag = img[0];
  if (!/\bwidth\s*=/.test(tag) || !/\bheight\s*=/.test(tag)) {
    throw new Error('ades: R-LAZY (L6) HARD — hero <img> tanpa width/height (CLS); beri dimensi pada foto hero (Fase 14)');
  }
  if (!/fetchpriority\s*=\s*["']high["']/.test(tag) && !/loading\s*=\s*["']eager["']/.test(tag)) {
    throw new Error('ades: R-LAZY (L6) HARD — hero <img> tidak eager (fetchpriority="high"); foto hero harus eager + berdimensi (Fase 14)');
  }
}

// R-ACCESS (S5, S12) HARD: skip link + focus-visible + reduced-motion +
// alt text. A violation THROWS.
function checkRAccess(html) {
  if (!/href="#utama"/.test(html)) {
    throw new Error('ades: R-ACCESS (S5/S12) HARD — skip link ke #utama tidak ada (Fase 14)');
  }
  if (!/:focus-visible/.test(html)) {
    throw new Error('ades: R-ACCESS (S5/S12) HARD — aturan :focus-visible tidak ada di CSS (Fase 14)');
  }
  if (!/prefers-reduced-motion/.test(html)) {
    throw new Error('ades: R-ACCESS (S5/S12) HARD — aturan prefers-reduced-motion tidak ada di CSS (Fase 14)');
  }
  const noAlt = (html.match(/<img\b[^>]*>/gi) ?? []).filter((t) => !/\balt=/.test(t));
  if (noAlt.length > 0) {
    throw new Error(`ades: R-ACCESS (S5/S12) HARD — ${noAlt.length} <img> tanpa alt (Fase 14)`);
  }
}

// ------------------------------------------------------- Fase 14 registry ---
// Fase 14 (C-06): layout dispatch is a registry (pattern → renderer),
// not an if/else chain. New patterns register here or at runtime via
// registerLayoutRenderer / compileContract's options.layoutRenderers.
// A pattern with no renderer FAILS the build (renderGeneric's silent
// TODO shell is deleted). NOTE for the validator worker: the validator
// still has its own closed LAYOUT_PATTERNS list — it must be opened to
// match this registry, or contracts using the new patterns will fail
// validation even though the compiler can render them.
export const LAYOUT_RENDERERS = new Map([
  ['hero', renderHero],
  ['price-board', renderPriceBoard],
  ['card-grid', renderCardGrid],
  ['proof-strip', renderCardGrid],
  ['steps', renderSteps],
  ['process', renderProcess],
  ['gallery', renderGallery],
  ['horizontal-scroll-gallery', renderHorizontalScrollGallery],
  ['faq', renderFaq],
  ['testimonials', renderTestimonials],
  ['case-study', renderCaseStudies],
  ['timetable', renderTimetable],
  ['hours-statement', renderHoursStatement],
  ['cta-band', renderCtaBand],
  ['reference-grid', renderReferenceGrid],
  ['showcase', renderShowcase],
  ['form', renderForm],
  ['service-price-ledger-by-system', renderPriceLedger],
  ['process-ledger', renderProcessLedger],
  ['proof-ledger', renderProofLedger],
  ['hero-photo-human-moment', renderHeroPhotoHumanMoment],
  ['ledger', renderLedger],
]);
export function registerLayoutRenderer(pattern, fn) {
  if (typeof pattern === 'string' && typeof fn === 'function') LAYOUT_RENDERERS.set(pattern, fn);
}

// Fase 14 (C-02/C-03/C-19/C-21): stylesheets for the new forms — hero
// framings, ledger forms, horizontal-scroll gallery, hours statement.
// These come AFTER the scaffold + shared CSS, so a framing's geometry
// wins over the scaffold's hero-photo rules where they conflict.
function cssFase14(heroGapPx) {
  return `
/* Fase 14 — hero framings */
/* Fase 24 (C-09): geometri hero full-bleed-photo dari deal — padding
   .wrap = gap section hero (LY-S3, ${heroGapPx}px), bukan angka tetap
   compiler 120px. Scrim gradien (ink-25 -> ink-55) DIHAPUS: tidak ada
   prinsip referensi yang memberi besaran scrim — sumbu scrim adalah
   kekosongan deal yang harus diturunkan, bukan dipertahankan sebagai
   angka compiler. */
.hero-framing-full-bleed-photo .hero-photo{position:absolute;inset:0;width:100%;height:100%;margin:0;overflow:hidden}
.hero-framing-full-bleed-photo .hero-photo img{width:100%;height:100%;object-fit:cover}
.hero-framing-full-bleed-photo .wrap{position:relative;z-index:2;padding-top:${heroGapPx}px;padding-bottom:${heroGapPx}px}
.hero-framing-immersive-image .hero-photo{position:relative;width:100%;height:70vh;margin:0;overflow:hidden}
.hero-framing-immersive-image .hero-photo img{width:100%;height:100%;object-fit:cover}
.hero-framing-immersive-image .hero-photo::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,var(--ink-0) 55%,var(--ink-55) 100%)}
.hero-framing-immersive-image .wrap{margin-top:-160px;position:relative;z-index:2}
.hero-framing-editorial-asymmetric .hero-photo{position:relative;top:auto;right:auto;bottom:auto;width:100%;height:calc(64vh - 3px);margin:0;overflow:hidden}
/* Fase 18 (v13, T01): hero editorial harus berakhir tepat di fold 900px —
   kolom foto 64vh membuat hero 903px (88 pad + 695 kolom + 32 wrap + 88
   pad). Kurangi 3px di sini, bukan di padding, supaya kolom copy tidak
   ikut bergeser. */
.hero-framing-editorial-asymmetric .hero-photo img{width:100%;height:100%;object-fit:cover}
.hero-framing-editorial-asymmetric .hero-photo::after{display:none}
.hero-editorial{display:grid;grid-template-columns:1.1fr .9fr;gap:48px;align-items:center}
.hero-framing-text-led .hero-photo{position:relative;width:100%;height:32vh;margin:24px 0 0;overflow:hidden}
.hero-framing-text-led .hero-photo img{width:100%;height:100%;object-fit:cover}
.hero-framing-text-led .hero-photo::after{display:none}
.hero-framing-interaction-led .hero-demo{margin-top:24px;border:2px solid var(--c-on-dark);border-radius:12px;padding:24px}
.hero-framing-monument-wordmark .hero-photo{position:absolute;inset:0;width:100%;height:100%;margin:0;overflow:hidden}
.hero-framing-monument-wordmark .hero-photo img{width:100%;height:100%;object-fit:cover}
.hero-framing-monument-wordmark .hero-photo::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,var(--ink-20) 0%,var(--ink-50) 100%)}
/* Fase 22 — hero evidence-strip: promise H1, strip
   of checkable facts directly below the H1, CTA, small live pill below
   the CTA. No hero-time numeral here by design (pattern warning: the time
   supports the promise, it must not be the biggest element). The strip is
   the framing's core, so it stays visible on mobile — unlike the editorial
   evidence line, which is desktop-only (Fase 18 v13: mobile hero already
   at 844px and the facts duplicate heroSub). Facts wrap; separators are
   aria-hidden. Photo (if declared) is a band below the CTA, like text-led.
   Run pilot-e2e-5 (T01): hero ended 11px past the 1440 fold and 85px past
   the 390 fold — strip/pill margins tightened and the photo band is 28vh
   desktop / 20vh on <=640px so the hero ends inside the first viewport. */
.hero-framing-evidence-strip .hero-evidence-strip{margin-top:8px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:baseline;font-size:16px;color:var(--c-on-dark);max-width:56ch}
.hero-framing-evidence-strip .hero-evidence-fact{font-weight:700}
.hero-framing-evidence-strip .hero-evidence-sep{color:var(--c-muted-on-dark)}
.hero-framing-evidence-strip .hero-live{margin-top:8px}
.hero-framing-evidence-strip .hero-photo{position:relative;width:100%;height:28vh;margin:24px 0 0;overflow:hidden}
.hero-framing-evidence-strip .hero-photo img{width:100%;height:100%;object-fit:cover}
.hero-framing-evidence-strip .hero-photo::after{display:none}
@media (max-width:640px){.hero-framing-evidence-strip .hero-photo{height:20vh}}
/* Fase 14 — horizontal-scroll gallery (scroll-snap, numbered captions) */
.hscroll-gallery{display:flex;gap:24px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:16px}
.hscroll-gallery figure{flex:0 0 78vw;max-width:900px;scroll-snap-align:start;margin:0}
.hscroll-gallery img{width:100%;height:68vh;object-fit:cover;border-radius:4px}
.hscroll-gallery figcaption{font-size:14px;margin-top:8px}
.hscroll-gallery .fig-num{font-weight:900;margin-right:8px}
/* Fase 14 — ledgers (price / proof) */
.ledger-group{padding-top:8px}
.ledger-group h3{font-size:16px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--c-muted);margin:0 0 4px}
.ledger-row{display:flex;align-items:baseline;gap:12px;padding:12px 0;border-bottom:1px solid var(--c-muted)}
.ledger-row .ledger-name{font-weight:800;font-size:17px}
.ledger-row .ledger-desc{color:var(--c-muted);font-size:16px}
.ledger-row .ledger-dots{flex:1;border-bottom:2px dotted var(--c-muted);min-width:24px}
.ledger-row .ledger-price{font-weight:900;white-space:nowrap}
/* Fase 14 — horizontal process ledger */
.process-ledger{display:flex;gap:24px;overflow-x:auto;padding:8px 0 16px;scroll-snap-type:x mandatory;list-style:none;margin:0}
.process-ledger .pstep{flex:0 0 280px;scroll-snap-align:start;border-top:4px solid var(--c-text);padding-top:16px}
/* Fase 14 — hours as a statement */
.hours-statement .big-statement{font-size:clamp(28px,5vw,48px);font-weight:900;line-height:1.15;max-width:22ch}
.hours-statement .address{font-size:18px;margin-top:16px}
.hours-statement .btn{margin-top:24px}
/* Fase 14 — hero-photo-human-moment */
.human-moment img{object-position:center 30%}
@media (max-width:860px){
  .hero-editorial{grid-template-columns:1fr}
  .hero-framing-immersive-image .hero-photo{height:52vh}
  /* Fase 18 (v13, T01-390): foto editorial 64vh = 540px di 390px membuat
     hero 1180px (fold 844px). Diukur: hero = 640px konten non-foto + tinggi
     foto — 204px -> hero 844px tepat. 204px juga memperbaiki crop: kotak
     350x204 (1,75) hampir sama aspeknya dengan tangkapan layar 1440x900
     (1,6), bukan irisan vertikal 350x540. RONDE 3: di <=640px foto jadi
     148px (lihat clearance header di blok media 640px) — 204px hanya
     berlaku 641–860px. */
  .hero-framing-editorial-asymmetric .hero-photo{height:204px}
  .hero-framing-full-bleed-photo .wrap{padding-top:${heroGapPx}px;padding-bottom:${heroGapPx}px}
  .hscroll-gallery figure{flex-basis:86vw}
  .hscroll-gallery img{height:52vh}
}
/* Fase 18 (v13, ronde 3): foto editorial 148px di <=640px — kompensasi
   clearance header 56px (blok media 640px di atas) supaya hero mobile
   tetap 844px (T01). Diletakkan DI SINI (setelah aturan 204px) karena
   cascade: selektor sama, aturan yang lebih akhir menang. */
@media (max-width:640px){
  .hero-framing-editorial-asymmetric .hero-photo{height:148px}
}
/* Fase 18 (v13, ronde 4): di <=360px header membungkus jadi 2 baris
   (112px: brand di atas, CTA di bawah) — clearance 56px tidak cukup dan
   H1 tertutup CTA (overlap di 320px, REAL). Tambah clearance jadi 112px
   untuk editorial + demo-led. Tidak ada gate tinggi hero di 320px (T01
   hanya 1440 + 390), jadi tanpa kompensasi foto. */
@media (max-width:360px){
  .hero-framing-editorial-asymmetric{padding-top:112px}
  .hero-framing-demo-led{padding-top:112px}
  .hero-framing-evidence-strip{padding-top:112px}
}
/* Fase 14 (v9) — editorial-ledger: full-bleed alternating fields, varied
   heads, demo-led hero, generic ledger. NOTE (12 Des 2026, R4): the
   odd-section dark-field rules used to live HERE in cssFase14 (shared) and
   painted EVERY site's odd sections dark — contrast FAILs
   (muted text on dark). They now live in the editorial-ledger branch of
   cssScaffold() (P7b), scoped .scaffold-editorial-ledger. What stays here
   is component CSS only: renderers that fire only when declared. */
.hero-demo-frame{margin:32px 0 24px}
.hero-demo-facade{position:relative;border:1px solid var(--c-muted);border-radius:12px;overflow:hidden;background:var(--c-surface)}
.hero-demo-facade img{display:block;width:100%;height:216px;object-fit:cover;object-position:top}
.hero-demo-load{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:var(--c-signal);color:var(--c-on-signal);font-weight:800;font-size:15px;padding:12px 20px;min-height:44px;border:0;border-radius:16px;cursor:pointer;white-space:nowrap;transition:transform .25s ease}
.hero-demo-frame iframe{display:block;width:100%;height:216px;border:1px solid var(--c-muted);border-radius:12px;background:var(--c-surface)}
.hero-demo-fallback{margin-top:12px;font-size:16px}
.hero-demo-fallback a{color:var(--c-on-dark);text-decoration:underline}
.ledger-item{padding:16px 0;border-bottom:1px solid var(--c-muted)}
.ledger-item .ledger-row{border-bottom:0;padding:0 0 8px}
.ledger-item .ledger-desc{color:var(--c-muted);font-size:16px;line-height:1.6;margin:8px 0 0;max-width:68ch}
.hero-evidence{margin-top:16px;font-size:16px;color:var(--c-muted-on-dark)}
/* Kartu .quote/.case SELALU di atas field -> teksnya warna on-field
   (kontras terbaik terhadap field, dihitung themeFor). Dulu --c-dark
   hardcode — benar untuk tema terang (field putih) tapi salah untuk tema
   gelap (field gelap + teks gelap). */
.quote,.case{color:var(--c-on-field)}
@media (max-width:860px){
  .hero-demo-frame iframe{height:152px}
  .hero-demo-facade img{height:152px}
}
/* Layar sempit: baris ledger membungkus (nama di atas, harga di bawah). */
@media (max-width:640px){
  .ledger-row{flex-wrap:wrap}
  .ledger-row .ledger-dots{display:none}
  .ledger-row .ledger-price{white-space:normal;text-align:left}
  .ledger-item .ledger-row .ledger-price{white-space:normal}
}
/* CTA di bawah ledger butuh jarak >= pergeseran reveal (gsap.from y:24):
   tanpa jarak, harga di baris terakhir yang ter-wrap menabrak CTA saat
   halaman baru dimuat (sebelum scroll) — overlap 11px di 390px. */
.ledger .btn{margin-top:28px}
`;
}

// ------------------------------------------------------------- main entry ---

export function compileContract(contract, content = {}, options = {}) {
  // STRANGLER (Fase 24, putusan scope 13 Des ~20:45): dispatch dulu.
  // Kontrak TANPA layout deal (katalog / Pilot 1 / v16) dibangun
  // SELURUHNYA oleh renderer legacy (compile-legacy.mjs = HEAD verbatim)
  // — output byte-identik dengan HEAD, bukan jalur yang ditambal.
  // Kontrak DENGAN layout deal (malformed -> layoutDeal throw,
  // fail-closed) dibangun oleh renderer deal di bawah ini. Tidak ada
  // jalur ketiga. layoutDeal() mengembalikan null bila tidak ada deal.
  const dealLayout = layoutDeal(contract);
  if (dealLayout === null) {
    return compileContractLegacy(contract, content, options);
  }
  const warnings = [];
  const placeholders = [];
  const motion = contract.motion ?? {};
  // Fase 14 (C-01): scaffoldFor THROWS on a missing/unknown scaffold —
  // there is no silent default and no warning-only fallback.
  const scaffold = scaffoldFor(contract);
  // Binding layout deal (hutang Fase 23): validasi deal di sini (throw
  // bila cacat) supaya build gagal SEBELUM ada file yang ditulis; layout
  // diteruskan ke cssFor via options. gapPx yang digantikan oleh spacing
  // deal dicatat sebagai warning (bukan error — deal yang menang, dan
  // apply-direction sudah menulis ulang gapPx di jalur pipeline; warning
  // ini menangkap kontrak yang dibangun langsung tanpa apply-direction).
  const layout = layoutDeal(contract);
  if (layout) {
    const gaps = layout.spacing.sectionGapsPx;
    let j = 0;
    for (const s of (contract.sections ?? [])) {
      if (isFooterSection(s)) continue;
      const gap = gaps[j++];
      if (Number.isInteger(s?.gapPx) && s.gapPx > 0 && s.gapPx !== gap) {
        warnings.push(`layout deal: section "${s.name}" gapPx ${s.gapPx} digantikan oleh deal.layout.spacing.sectionGapsPx ${gap} (terapkan ulang direction agar kontrak jujur)`);
      }
    }
  }
  // Fase 28 (Pekerja C): slot deal divalidasi di sini (throw bila cacat)
  // supaya build gagal SEBELUM ada file yang ditulis, cermin layout di
  // atas; slot diteruskan ke cssFor via options (tanpa slot -> null,
  // tidak ada CSS slot yang di-emit).
  const slots = dealSlots(contract);
  const theme = themeFor(contract);
  const revealBudget = { remaining: motion.revealCount ?? 0, used: 0 };
  const sections = contract.sections ?? [];
  // Fase 24 (C-18): binding contract.moments -> renderer. Momen yang
  // di-deal WAJIB punya renderer; momen tanpa renderer (atau momen yang
  // bertentangan dengan bentuk galeri yang dideklarasikan section)
  // membuat build GAGAL — momen yang "menang" di gate tapi tidak
  // terlihat di halaman adalah hutang binding yang sudah diketahui
  // (MO-1: lightbox-gallery -> lightbox-grid; horizontal-gallery ->
  // horizontal-scroll; Fase 28: feature-gallery -> feature-grid).
  // Bentuk galeri yang terikat momen menjadi default
  // section gallery yang tidak mendeklarasikan galleryForm (via
  // ctx.momentGalleryForm di renderGallery). Peta ini dipakai juga oleh
  // scripts/apply-direction.mjs, yang menulis ulang galleryForm section
  // ke bentuk terikat momen SEBELUM build (satu sumber, bukan dua peta).
  const moments = (contract.moments ?? []).map((m) => (typeof m === 'string' ? m : m?.id)).filter((id) => typeof id === 'string' && id.length > 0);
  const momentForms = [...new Set(moments.map((id) => {
    const form = MOMENT_GALLERY_FORMS[id];
    if (!form) throw new Error(`ades: contract.moments "${id}" tidak ada renderer — momen yang di-deal harus punya binding renderer (lightbox-gallery -> lightbox-grid, horizontal-gallery -> horizontal-scroll, feature-gallery -> feature-grid); momen tanpa renderer membuat build gagal (Fase 24 C-18, fail-closed).`);
    return form;
  }))];
  if (momentForms.length > 1) {
    throw new Error(`ades: contract.moments mengikat dua bentuk galeri berbeda (${momentForms.join(' + ')}) — satu halaman hanya punya satu bentuk galeri (Fase 24 C-18, fail-closed).`);
  }
  const momentGalleryForm = momentForms[0] ?? null;
  if (momentGalleryForm && !sections.some((s) => s.layoutPattern === 'gallery')) {
    throw new Error(`ades: contract.moments "${moments[0]}" mengikat galeri ${momentGalleryForm} tapi kontrak tidak punya section gallery — momen tanpa galeri tidak bisa dirender (Fase 24 C-18, fail-closed).`);
  }
  for (const s of sections) {
    if (s.layoutPattern === 'gallery' && momentGalleryForm && s.galleryForm && s.galleryForm !== momentGalleryForm) {
      throw new Error(`ades: section "${s.name}" galleryForm "${s.galleryForm}" bertentangan dengan momen "${moments[0]}" (mengikat ${momentGalleryForm}) — samakan deklarasi galeri dengan momen yang di-deal (Fase 24 C-18, fail-closed).`);
    }
  }
  // Fase 24 (C-12): theme-color meta dari band hero yang di-deal
  // (LY-C1): hero gelap -> warna gelap tema, hero terang -> warna bg.
  const heroBand = layout.composition.sections[(contract.sections ?? []).findIndex((s) => s.layoutPattern === 'hero')]?.band ?? 'light';
  const themeColor = heroBand === 'dark' ? theme.dark : theme.bg;
  // Fase 9B learnings — build-time warnings (never errors; see the
  // helpers above for the evidence behind each one). Simulation of
  // these checks over the 4 example contracts is in
  // workspace/ades-phase9/fidelity/analysis/simulate_checks.py.
  // Fase 14 (QA_MAP §6): result checks R-* (warnings, never errors —
  // except R-LAZY / R-ACCESS, which are HARD and throw after the page
  // is built). The L1–L9/M1–M8 hard gates are deleted; their learnings
  // live on as these checks, each citing its source.
  const diagnostics = [];
  checkRHero(contract, warnings);
  // Fase 18: compiler membaca data/motion-policy.json (peringatan,
  // bukan hard-fail — lihat checkMotionPolicy).
  const motionPolicyChecked = checkMotionPolicy(contract, warnings, options);
  checkROrder(sections, content, warnings);
  checkKindDuplicates(sections, content, diagnostics);
  checkRH1(contract, warnings);
  checkRPeople(contract, content, warnings);
  checkWordmarkContrast(contract, warnings);
  checkProofPlacement(contract, sections, warnings);
  checkRProof(contract, content, warnings);
  checkTestimonialAttribution(contract, content, warnings, diagnostics);
  checkRRisk(contract, content, warnings);
  checkRAttr(contract, content, warnings);
  checkDualHeroCTA(contract, warnings);
  checkRClose(contract, content, warnings);
  checkRObjection(contract, content, warnings);
  checkRLimits(contract, content, warnings);
  checkRJsonLd(contract, content, warnings);
  const formSection = sections.find((s) => s.layoutPattern === 'form');
  // The form section's anchor: "(form)"-marked sections take "pesan",
  // unmarked form sections slug from their name ("Booking Kursi Kamu" ->
  // "booking-kursi-kamu"). Service cards, CTA bands and buttons link here.
  const formId = formSection ? sectionId(formSection) : 'pesan';
  // Fase 6C: sites with no form section (Pilot 1 v2) must not link order
  // CTAs at a dead "#pesan" anchor — v1 shipped two "Pesan paket starter"
  // buttons pointing at an id that does not exist. Without a form, every
  // order CTA falls back to the hero primary CTA destination (WhatsApp for
  // Pilot 1). Sites WITH a form are unaffected (orderHref is the form
  // anchor, exactly as before).
  const orderHref = formSection ? `#${formId}` : (contract.hero?.primaryCTA?.destination ?? '#pesan');
  const ctx = {
    contract,
    content,
    placeholders,
    formId,
    orderHref,
    momentGalleryForm,
    onDark: false,
    sectionName: '',
    rv() {
      // Fase 16: motion.revealSection (opsional) membatasi budget ke SATU
      // section — V8 hanya mengizinkan satu momen orkestrasi. Tanpa
      // revealSection, perilaku lama (habis sesuai urutan dokumen).
      if (revealBudget.remaining <= 0) return '';
      const only = motion.revealSection;
      if (typeof only === 'string' && only.length > 0 && ctx.sectionName !== only) return '';
      revealBudget.remaining -= 1; revealBudget.used += 1; return ' reveal';
    },
    rvAttr() {
      if (revealBudget.remaining <= 0) return '';
      const only = motion.revealSection;
      if (typeof only === 'string' && only.length > 0 && ctx.sectionName !== only) return '';
      revealBudget.remaining -= 1; revealBudget.used += 1; return ' class="reveal"';
    },
  };

  // Fase 6A: declared resources -> footer "Dibangun Dengan" credit.
  const resourceResult = resolveResources(contract, options.resourcesDir);
  ctx.builtWith = resourceResult.html;
  for (const w of resourceResult.warnings) warnings.push(w);
  for (const p of resourceResult.placeholders) placeholders.push(p);

  // Fase 7A: pattern + motion + declared + font resources -> validated,
  // auto-vendored. Throws on an unknown/unverified required resource.
  const requiredResult = collectRequiredResources(contract, { patternsDir: options.patternsDir, resourcesDir: options.resourcesDir });
  for (const w of requiredResult.warnings) warnings.push(w);

  const business = content.business ?? {};
  const title = content.title ?? `${business.name ?? 'ADES'} — ${business.kind ?? ''}, ${business.city ?? ''}`.replace(/,\s*$/, '');
  const metaDescription = content.metaDescription ?? String(contract.brief ?? '').slice(0, 160);
  const brandWords = (business.shortName ?? business.name ?? 'ADES').split(/\s+/);
  const brandHtml = brandWords.length > 1
    ? `${escapeHtml(brandWords.slice(0, -1).join(' '))} <b>${escapeHtml(brandWords[brandWords.length - 1])}</b>`
    : escapeHtml(brandWords[0]);
  const nav = (content.nav ?? []).map((n) => `      <a href="${escapeAttr(n.href)}">${escapeHtml(n.label)}</a>`).join('\n');

  // Fase 14 (C-06): dispatch is a registry, not an if/else chain.
  // options.layoutRenderers lets a caller register more patterns
  // (e.g. from data/patterns/) without touching this file.
  const layoutRegistry = new Map(LAYOUT_RENDERERS);
  for (const [pattern, fn] of Object.entries(options.layoutRenderers ?? {})) {
    if (typeof fn === 'function') layoutRegistry.set(pattern, fn);
  }
  const bodySections = [];
  const wordCounts = {};
  let footerHtml = '';
  let prevLayout = '';
  for (const [sectionIdx, section] of sections.entries()) {
    // Fase 24 (C-07): terang/gelap HANYA dari komposisi deal — bukan
    // dari nama pola ('steps'/'timetable' dulu selalu gelap). Kicker
    // sectionHead + .on-dark mengikuti band deal section ini.
    ctx.onDark = layout.composition.sections[sectionIdx]?.band === 'dark';
    ctx.sectionName = section.name ?? '';
    // Fase 13: the section directly after the hero is the static-proof
    // handoff (qa-commercial check 11 looks for [data-static-handoff]
    // there when handoff.kind is static-proof).
    ctx.afterHero = prevLayout === 'hero';
    let html = '';
    const pattern = section.layoutPattern;
    if (pattern === 'single-column' && /3D/i.test(section.name ?? '') && (contract.patterns ?? []).some((p) => (p?.pattern ?? p) === 'threejs-signature-scene')) html = renderWebglSection(ctx, section);
    else if (pattern === 'single-column' && /footer/i.test(section.name ?? '')) footerHtml = renderFooter(ctx, section);
    else {
      const renderFn = layoutRegistry.get(pattern);
      if (typeof renderFn !== 'function') {
        throw new Error(`ades: layoutPattern "${pattern}" (section "${section.name}") tidak ada renderer — daftarkan renderer untuk pola ini (registerLayoutRenderer / options.layoutRenderers) atau hapus pola dari kontrak (Fase 14 C-06).`);
      }
      html = renderFn(ctx, section);
    }
    // Fase 14 (C-18/R-FOCUS): the emitted hero is checked for one
    // dominant first impression (relative area/contrast dominance, not
    // the old cap-15 element budget).
    if (section.layoutPattern === 'hero' && html) checkRFocus(html, contract, warnings);
    if (html) {
      bodySections.push(html);
      // Word count counts VISIBLE text only: hidden error/confirm panels are
      // excluded, matching qa-commercial check 3 (visible words per section).
      const visible = html
        .replace(/<div class="(?:error|confirm)-panel"[^>]*hidden[^>]*>[\s\S]*?<\/div>/g, ' ')
        .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      wordCounts[section.name] = wordCount(visible);
      // Kalibrasi per jenis situs (docs/qa/site-kind-calibration.md):
      // section form di situs fungsional mendapat batas efektif
      // maxWordsPerSection + 30 kata per langkah form.
      const max = sectionWordCap(contract, section);
      if (typeof max === 'number' && wordCounts[section.name] > max) {
        warnings.push(`section "${section.name}" has ${wordCounts[section.name]} visible words, over text.maxWordsPerSection=${contract.text?.maxWordsPerSection} (effective cap ${max} for this section)`);
      }
      // Fase 14 (C-10): handoff band, directly under the hero (not a
      // section, so it is not word-counted with any section). The kind
      // is looked up in the open HANDOFF_RENDERERS registry; an
      // unregistered kind fails the build.
      if (section.layoutPattern === 'hero' && contract.hero?.handoff?.kind) {
        const handoffFn = HANDOFF_RENDERERS.get(contract.hero.handoff.kind);
        if (typeof handoffFn !== 'function') {
          throw new Error(`ades: hero.handoff.kind "${contract.hero.handoff.kind}" tidak ada renderer handoff — pilih salah satu dari: ${[...HANDOFF_RENDERERS.keys()].join(', ')} (Fase 14 C-10).`);
        }
        const handoffHtml = handoffFn(ctx);
        if (handoffHtml) bodySections.push(handoffHtml);
      }
    }
    prevLayout = section.layoutPattern;
  }
  if (revealBudget.remaining > 0) {
    warnings.push(`reveal budget not used up: motion.revealCount=${motion.revealCount}, emitted ${revealBudget.used} .reveal elements — qa-commercial check 6 requires an exact match`);
  }
  if (revealBudget.used !== (motion.revealCount ?? 0)) {
    warnings.push(`.reveal count mismatch: declared ${motion.revealCount}, emitted ${revealBudget.used}`);
  }

  // Fase 24 (C-11): anggaran signal WAJIB dideklarasikan
  // (colorRoles.signalPlacements + colorRoles.signalMaxElements).
  // Eskalasi warning Fase 14 C-13 menjadi fail-closed: tanpa deklarasi,
  // build GAGAL — compiler tidak lagi mengarang daftar placement Roda
  // (header/hero CTA, submit, status, closed-day, h1.hl) atau default
  // angka 6. Angka anggaran adalah keputusan per-deal (prinsip
  // accent-discipline menopang ADANYA anggaran, bukan angkanya).
  const declaredPlacements = contract.colorRoles?.signalPlacements;
  const declaredMax = contract.colorRoles?.signalMaxElements;
  if (!Array.isArray(declaredPlacements) || declaredPlacements.length === 0) {
    throw new Error('ades: colorRoles.signalPlacements tidak dideklarasikan — anggaran signal wajib di-deal (daftar placement eksplisit); tanpa itu build gagal (Fase 24 C-11, fail-closed).');
  }
  if (!Number.isInteger(declaredMax) || declaredMax <= 0) {
    throw new Error(`ades: colorRoles.signalMaxElements tidak dideklarasikan — anggaran signal wajib di-deal (bilangan bulat > 0, dapat ${JSON.stringify(declaredMax)}); tanpa itu build gagal (Fase 24 C-11, fail-closed).`);
  }
  const signalEmitted = [...declaredPlacements];
  const signalMax = declaredMax;
  if (signalEmitted.length > signalMax) {
    warnings.push(`signal elements emitted (${signalEmitted.length}) exceed colorRoles.signalMaxElements=${signalMax}`);
  }

  const html = `<!DOCTYPE html>
<html lang="${escapeAttr(content.lang ?? 'id')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="${themeColor}">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeAttr(metaDescription)}">
<meta name="site-kind" content="${escapeAttr(siteKindOf(contract))}">
${jsonLdFor(content, contract)}
${fontPreloadLinks(contract)}
${externalDepsHead(contract)}
${cssVendorLinks(requiredResult)}
<style>
${cssFor(contract, { ...options, layout, slots })}
</style>
</head>
<body class="scaffold-${scaffold}">
<a class="skip-link" href="#utama">Lewati ke konten utama</a>
<header class="site">
  <div class="wrap">
    <a class="brand" href="#utama" translate="no">${brandHtml}</a>
    <nav class="main" aria-label="Navigasi utama">
${nav}
    </nav>
    <a class="cta" href="${escapeAttr(contract.hero?.primaryCTA?.destination ?? '#pesan')}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking')}</a>
  </div>
</header>
<main id="utama" tabindex="-1">
${bodySections.join('\n\n')}
</main>
${footerHtml}
${bookingScript(content, contract)}
${motionScript(contract, requiredResult.vendorTags)}
${heroScript(contract, content)}
${processScript(contract)}
${lenisScript(contract)}
${webglScript(contract)}
${galleryScript(contract)}
${faqScript(contract)}
</body>
</html>
`;

  // Fase 14 (QA_MAP §6): R-CONTACT is a warning; R-LAZY and R-ACCESS
  // are HARD — a violation throws and the build fails.
  {
    const pageText = html.replace(/<script[\s\S]*?<\/script>/gi, ' ');
    if (formSection && !/(wa\.me|tel:|mailto:|google\.com\/maps)/.test(pageText)) {
      warnings.push('R-CONTACT (L5/T5): no digital contact path outside the booking form (wa.me / tel: / mailto: / maps) — a visitor who will not fill the form cannot reach the business');
    }
    const heroFree = pageText.replace(/<section class="hero[^"]*"[\s\S]*?<\/section>/g, ' ');
    // Fase 9C amendment (kept): data:-URI images are inline — there is
    // no fetch to defer — and the WebGL fallback image is excluded (it
    // is shown by JS only when WebGL fails). Only network images count.
    const lazyMissing = (heroFree.match(/<img\b[^>]*>/gi) ?? []).filter((t) => !/loading\s*=\s*["']lazy["']/.test(t) && !/src\s*=\s*["']data:/.test(t) && !/data-webgl-fallback/.test(t)).length;
    if (lazyMissing > 0) {
      throw new Error(`ades: R-LAZY (L6) HARD — ${lazyMissing} below-fold <img> without loading="lazy"; below-fold images must lazy-load (Fase 14)`);
    }
    checkRLazyHero(html);
    checkRAccess(html);
  }

  return {
    html,
    report: {
      scaffold,
      warnings,
      diagnostics,
      placeholders,
      revealUsed: revealBudget.used,
      revealDeclared: motion.revealCount ?? 0,
      motionPolicyChecked,
      signalEmitted,
      signalMax,
      wordCounts,
      sections: sections.map((s) => s.name),
      resourcesUsed: resourceResult.used,
      resourcesDeclared: Array.isArray(contract.resources) ? contract.resources.length : 0,
      resourcesRequired: requiredResult.required,
      resourcesRequiredVia: requiredResult.via,
      resourcesAutoVendored: [...new Set(requiredResult.vendorTags.map((t) => t.resource))],
      cssVendorTags: [...new Set((requiredResult.cssTags ?? []).map((t) => t.resource))],
      vendorFiles: requiredResult.vendorFiles,
      resourcesMissingVendor: requiredResult.missingVendor,
    },
  };
}
