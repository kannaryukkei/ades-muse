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
import { join, resolve } from 'node:path';
import { escapeAttr, escapeHtml, sectionId, wordCount } from './util.mjs';
import { contrastRatio, parseHex, relativeLuminance } from './contrast.mjs';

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
  const byName = new Map(tokens.map((t) => [t.name, t]));
  const roles = contract.colorRoles?.roles ?? {};
  const byRole = (role) => tokens.filter((t) => roles[t.name] === role);
  const brand = byRole('brand')[0] ?? tokens[0] ?? { name: 'ink', hex: '#1E2A2E' };
  const inkTok = byName.get('ink') ?? brand;
  const isDark = (luminance(inkTok.hex) ?? 0) > 0.5;
  const bgRole = byRole('background');
  const bg = isDark ? brand : (byName.get('paper') ?? bgRole[0] ?? brand);
  const surface = byName.get('slate')
    ?? bgRole.find((t) => t.hex.toUpperCase() !== String(bg.hex).toUpperCase())
    ?? brand;
  const field = byName.get('white') ?? (isDark ? (bgRole[0] ?? brand) : brand);
  const text = inkTok;
  const muted = byName.get('steel') ?? byName.get('ink-2')
    ?? byRole('text').find((t) => t.name !== text.name) ?? text;
  const signal = tokens.find((t) => String(t.hex).toUpperCase() === String(contract.colorRoles?.signalHex ?? '').toUpperCase())
    ?? byRole('signal')[0] ?? brand;
  const onDark = byName.get('paper')
    ?? ((luminance(inkTok.hex) ?? 0) > 0.5 ? inkTok : null)
    ?? [...tokens].sort((a, b) => (luminance(b.hex) ?? 0) - (luminance(a.hex) ?? 0))[0]
    ?? { hex: '#FFFFFF' };
  const bestOn = (hex) => {
    let best = null;
    let bestRatio = -1;
    for (const t of tokens) {
      const r = contrastRatio(t.hex, hex);
      if (r !== null && r > bestRatio) { bestRatio = r; best = t; }
    }
    return best ?? text;
  };
  const wa = byName.get('wa') ?? signal;
  return {
    isDark,
    bg: bg.hex,
    dark: brand.hex,
    darkRgb: rgbTriplet(brand.hex) ?? '0, 0, 0',
    surface: surface.hex,
    field: field.hex,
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
 * H1 two-tone rule (Fase 6B). The highlighted line takes highlightColor;
 * the LAST line takes actionColor; every other line is plain text. The old
 * rule coloured EVERY non-lead line with the action colour, which is wrong
 * for Arunika ("Potong rapi. / Tanpa antre. / Harga jelas." — only line 3
 * is amber in the original). It is also exactly the Roda Pagi rule for a
 * 2-line H1 (line 1 highlight, line 2 action) and the Fase 2 "baris 1
 * putih, baris 2 oranye" decision. Returns the action line's index, or -1
 * when there is none (single line, or the highlighted line IS the last).
 */
function h1ActionLineIndex(hero) {
  const lines = Array.isArray(hero?.h1Lines) ? hero.h1Lines : [];
  if (lines.length < 2) return -1;
  const hl = hero.highlightedLine ?? 0;
  const last = lines.length - 1;
  return hl === last ? -1 : last;
}

// Fase 12 — page scaffolds: three genuinely different shapes for the
// same contract, so the iteration loop can challenge one shape with
// another instead of nudging numbers on a single scaffold.
//   monument    — the historic shape: giant outline wordmark hero
//                  (pattern monument-wordmark-hero) + marquee handoff,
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
export const SCAFFOLDS = ['monument', 'proof-first', 'narrative'];
export function scaffoldFor(contract) {
  const s = contract?.scaffold;
  return SCAFFOLDS.includes(s) ? s : 'monument';
}

// ---------------------------------------------------------------- CSS ---

function cssFor(contract) {
  const tokens = contract.palette?.tokens ?? [];
  const vars = tokens.map((t) => `  --${t.name}:${t.hex};`).join('\n');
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
  const fontStack = families === 'system-ui'
    ? 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'
    : (GENERIC.some((g) => families.toLowerCase().includes(g)) ? families : `${families},system-ui,sans-serif`);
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
  const hlHex = contract.hero?.highlightColor ?? theme.signal;
  const hlFill = rgbTriplet(hlHex);
  const wordmarkFill = hlFill ? `rgba(${hlFill},.22)` : hlHex;
  const wordmarkStroke = hlFill ? `rgba(${hlFill},.9)` : hlHex;

  return `:root{
${vars}
  --c-bg:${theme.bg};
  --c-text:${theme.text};
  --c-dark:${theme.dark};
  --c-surface:${theme.surface};
  --c-field:${theme.field};
  --c-muted:${theme.muted};
  --c-muted-on-dark:${theme.mutedOnDark};
  --c-signal:${theme.signal};
  --c-signal-on-dark:${theme.signalOnDark};
  --c-signal-on-surface:${theme.signalOnSurface};
  --c-on-dark:${theme.onDark};
  --c-on-signal:${theme.onSignal};
  --c-wa:${theme.wa};
  --c-on-wa:${theme.onWa};
}
*{box-sizing:border-box}
html{scroll-behavior:${selective && !lenisOn ? 'smooth' : 'auto'}}
body{margin:0;font-family:${fontStack};background:var(--c-bg);color:var(--c-text);font-size:${basePx}px;line-height:1.55}
h1,h2,h3{line-height:1.08;margin:0}
p{margin:0}
a{color:inherit}
img{display:block;max-width:100%;height:auto}
.wrap{max-width:1120px;margin:0 auto;padding:0 ${gutter}px}
:focus-visible{outline:3px solid var(--c-text);outline-offset:2px;box-shadow:0 0 0 5px var(--c-bg)}
.todo{border:2px dashed var(--c-muted);border-radius:4px;padding:12px 16px;color:var(--c-muted);font-size:14px;margin:12px 0}
.visually-hidden{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;line-height:0}
.hero h1.visually-hidden{line-height:0}

/* demo strip + header */
.strip{background:var(--c-bg);color:var(--c-text);font-weight:800;font-size:13px;letter-spacing:${labelLsCss}em;text-transform:uppercase;text-align:center;padding:8px 12px}
header.site{background:var(--c-dark);color:var(--c-on-dark);position:sticky;top:0;z-index:20}
header.site .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:20px;min-height:56px}
.brand{font-weight:900;font-size:20px;letter-spacing:${labelLsCss}em;text-decoration:none;text-transform:uppercase;display:inline-flex;align-items:center;min-height:44px}
.brand b{color:var(--c-on-dark)}
nav.main{margin-left:auto;display:flex;gap:4px}
nav.main a{color:var(--c-on-dark);text-decoration:none;font-size:15px;font-weight:600;padding:12px 10px;min-height:44px;display:inline-flex;align-items:center}
nav.main a:hover{color:var(--c-on-dark);text-decoration:underline}
header.site .cta{flex-shrink:0}
/* In-page button (ink pill, NOT signal orange — the signal budget is spent
   on the six structural placements, so section CTAs use ink). Shared by the
   price-board and hours buttons. This rule MUST precede .cta: the hero CTA
   carries both classes ("cta btn", for the v2.3 button kind), and .cta's
   orange background must win over .btn's ink one. */
.btn{display:inline-flex;align-items:center;min-height:48px;background:var(--c-dark);color:var(--c-on-dark);font-weight:900;text-transform:uppercase;font-size:14px;letter-spacing:${labelLsCss}em;padding:12px 22px;border-radius:999px;text-decoration:none;white-space:nowrap}
.btn:hover{transform:translateY(-2px)}
.cta{display:inline-flex;align-items:center;min-height:48px;background:var(--c-signal);color:var(--c-on-signal);font-weight:900;text-transform:uppercase;font-size:14px;letter-spacing:${labelLsCss}em;padding:12px 22px;border-radius:999px;text-decoration:none;white-space:nowrap;${selective ? 'transition:transform .25s ease,box-shadow .25s ease' : ''}}
.cta:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.25)}
.ghost{display:inline-flex;align-items:center;min-height:48px;border:2px solid var(--c-on-dark);color:var(--c-on-dark);font-weight:800;text-transform:uppercase;font-size:14px;letter-spacing:${labelLsCss}em;padding:12px 20px;border-radius:999px;text-decoration:none;white-space:nowrap}
.ghost:hover{border-color:var(--c-on-dark);color:var(--c-on-dark);background:rgba(255,255,255,.12)}

/* hero — full-bleed photo field with overlapping ink panel */
.hero{position:relative;background:var(--c-dark);color:var(--c-on-dark);overflow:hidden}
.hero-photo{position:absolute;top:0;right:0;bottom:0;width:42%;margin:0;overflow:hidden}
.hero-photo img{width:100%;height:100%;object-fit:cover;object-position:center 30%}
.hero-photo::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--c-dark) 0%,rgba(${theme.darkRgb},.55) 22%,rgba(${theme.darkRgb},0) 55%)}
.hero-photo figcaption{position:absolute;right:12px;bottom:12px;z-index:2;background:var(--c-dark);color:var(--c-on-dark);font-size:12px;font-weight:700;letter-spacing:.02em;padding:6px 10px;border-radius:999px;max-width:calc(100% - 24px);text-align:right}
.hero-badge{position:absolute;left:12px;bottom:12px;z-index:2;background:var(--c-dark);color:var(--c-on-dark);font-size:13px;font-weight:800;padding:8px 12px;border-radius:999px;max-width:calc(100% - 24px)}
.hero .wrap{position:relative;z-index:2;padding-top:40px;padding-bottom:48px}
.kicker{font-size:14px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--c-on-dark)}
.hero h1{font-size:${h1Size};font-weight:${displayWeight};text-transform:uppercase;letter-spacing:-.02em;line-height:1.05;margin:12px 0 0;max-width:16ch}
.hero h1 .line{display:block}
.hero h1 .hl{color:var(--c-signal-on-dark)}
.hero h1 .lead{color:${tokenVar(contract, contract.hero?.highlightColor)}}
.hero h1 br{display:none}
/* Monument wordmark (Pangkas Senja): the visible H1 is the giant outline
   wordmark; the text H1 is visually hidden. Size from type.scale.display. */
.hero-wordmark{width:100vw;margin:12px 0 0 calc(-50vw + 50%);text-align:center;font-size:${displaySize};font-weight:${displayWeight};line-height:1.36;letter-spacing:.01em;color:${wordmarkStroke};-webkit-text-fill-color:${wordmarkFill};-webkit-text-stroke:2.5px ${wordmarkStroke};will-change:transform}
/* Annotated hero photo (Pangkas Senja): expert dots + labels over the
   photo, toggled by the round eye button; off until the visitor opens it. */
.eye-toggle{position:absolute;top:16px;left:16px;z-index:3;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--c-signal);border:1px solid var(--c-signal);color:var(--c-on-signal);cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}
.eye-toggle[aria-pressed="true"]{background:var(--c-dark);color:var(--c-signal);border-color:var(--c-signal)}
.hero-anno{position:absolute;inset:0;z-index:2;pointer-events:none}
.anno-dot{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:var(--c-signal);border:2px solid var(--c-on-dark);box-shadow:0 0 0 4px rgba(0,0,0,.25)}
.anno-label{position:absolute;transform:translate(14px,-50%);font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--c-on-dark);text-shadow:0 1px 6px rgba(0,0,0,.6);white-space:nowrap}
.hero-time{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 20px;margin-top:12px}
.hero-time .big{font-size:clamp(24px,4.5vw,30px);font-weight:700;letter-spacing:-.02em;color:var(--c-on-dark);line-height:.9}
.hero-time .unit{font-size:clamp(18px,2.6vw,26px);font-weight:900;text-transform:uppercase;letter-spacing:${labelLsCss}em;color:var(--c-on-dark)}
.hero-sub{max-width:56ch;color:var(--c-on-dark);font-size:17px;margin-top:12px}
.hero-facts{margin-top:16px;display:flex;flex-wrap:wrap;gap:10px 28px;color:var(--c-on-dark);font-size:15px;align-items:center}
.hero-facts b{color:var(--c-on-dark)}
.status{display:inline-flex;align-items:center;min-height:32px;background:var(--c-wa);color:var(--c-on-wa);font-weight:800;font-size:13px;text-transform:uppercase;letter-spacing:${labelLsCss}em;padding:6px 12px;border-radius:999px}
.hero-cta{margin-top:20px;display:flex;flex-wrap:wrap;gap:14px;align-items:center}
/* Fase 12 scaffolds — shape differences the compiler actually renders.
   monument: the base rules above ARE the monument shape (42% side photo,
   marquee handoff); nothing to override. proof-first: compact hero so the
   proof strip dominates. narrative: text-led hero, photo as a band below. */
.scaffold-proof-first .hero-photo{width:30%}
.scaffold-proof-first .hero .wrap{padding-top:28px;padding-bottom:32px}
.scaffold-proof-first .hero h1{font-size:clamp(1.75rem,7vw,2.75rem);max-width:20ch}
.scaffold-proof-first .proof-strip{padding-top:40px;padding-bottom:40px}
.scaffold-proof-first .proof-strip .proof-stat .stat{font-size:clamp(32px,4.5vw,44px)}
.scaffold-narrative .hero{display:flex;flex-direction:column}
.scaffold-narrative .hero .wrap{order:1;padding-top:40px;padding-bottom:32px}
.scaffold-narrative .hero h1{max-width:24ch}
.scaffold-narrative .hero-sub{max-width:68ch}
.scaffold-narrative .hero-photo{position:relative;width:100%;height:38vh;order:2}
.scaffold-narrative .hero-photo::after{background:linear-gradient(180deg,rgba(${theme.darkRgb},0) 55%,var(--c-dark) 100%)}

/* marquee handoff band (Arunika): signal band under the hero, items looped x2 */
.marquee{background:var(--c-signal);color:var(--c-on-signal);overflow:hidden;padding:0}
.marquee-track{display:flex;gap:32px;width:max-content;padding:10px 0;white-space:nowrap;font-weight:800;font-size:15px;text-transform:uppercase;letter-spacing:${labelLsCss}em;animation:marquee 32s linear infinite}
.marquee:hover .marquee-track{animation-play-state:paused}
@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.marquee-track{animation:none}}

/* sections */
section{padding:72px 0}
.section-head{margin-bottom:36px;max-width:60ch}
.section-head.center{margin-left:auto;margin-right:auto;text-align:center}
.section-head h2{font-size:${h2Size};font-weight:${displayWeight};text-transform:uppercase;letter-spacing:-.01em}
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
.svc-group h3{font-size:14px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--c-muted);margin:0 0 4px}
.svc{display:flex;align-items:baseline;gap:16px;padding:18px 0;border-bottom:2px solid var(--c-text);${selective ? 'transition:transform .3s ease' : ''}}
.svc:hover{transform:translateX(4px)}
.svc-name{font-weight:800;font-size:19px}
.svc-desc{color:var(--c-muted);font-size:15px;margin-top:2px}
.svc-price{margin-left:auto;font-size:clamp(24px,3.4vw,34px);font-weight:900;white-space:nowrap}
.svc-note{font-size:13px;color:var(--c-muted);margin-top:4px}
.svc-note b{color:var(--c-text)}

/* steps — photo-led */
.steps{background:var(--c-dark);color:var(--c-on-dark)}
.steps-grid{display:grid;grid-template-columns:1fr 1.1fr;gap:48px;align-items:stretch}
.steps-photo{margin:0;border-radius:4px;overflow:hidden}
.steps-photo img{width:100%;height:100%;object-fit:cover;min-height:320px}
.steps-photo figcaption{background:var(--c-surface);color:var(--c-on-dark);font-size:13px;padding:10px 14px}
.step{padding:22px 0;border-bottom:2px solid var(--c-surface)}
.step:first-child{padding-top:0}
.step-num{font-size:clamp(34px,4vw,48px);font-weight:900;color:var(--c-on-dark);line-height:1}
.step h3{font-size:20px;font-weight:800;margin:8px 0 4px;text-transform:none}
.step p{color:var(--c-on-dark);font-size:16px;max-width:52ch}
.steps-rule{height:4px;background:var(--c-on-dark);border:0;margin:0}

/* process — photo-less numbered steps (Fase 6B) */
.process{background:var(--c-bg)}
.process-list{list-style:none;margin:0;padding:0}
.process-list .pstep{padding:22px 0;border-bottom:2px solid var(--c-text)}
.process-list .pstep:first-child{padding-top:0}
.pstep-num{font-size:clamp(34px,4vw,48px);font-weight:900;color:var(--c-text);line-height:1;font-variant-numeric:tabular-nums}
.pstep h3{font-size:20px;font-weight:800;margin:8px 0 4px}
.pstep p{color:var(--c-muted);font-size:16px;max-width:52ch}
/* sticky scrollytelling process (Arunika): big number + rail pinned left,
   steps scroll past on the right; static single column under 861px. */
.process-sticky{display:grid;grid-template-columns:320px 1fr;gap:48px;align-items:start}
.process-pin{position:sticky;top:88px}
.process-big{font-size:clamp(72px,9vw,120px);font-weight:900;line-height:1;color:var(--c-text);font-variant-numeric:tabular-nums}
.process-now{font-size:13px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--c-muted);margin-top:12px}
.process-rail{height:4px;background:var(--c-text);margin:0 0 8px}
.process-track{width:4px;height:160px;background:var(--c-muted);opacity:.35;border-radius:99px;margin-top:16px;overflow:hidden}
.process-fill{display:block;width:100%;height:25%;background:var(--c-signal);border-radius:99px;transition:height .3s ease}
.process-steps{list-style:none;margin:0;padding:0}
.process-steps .pstep{padding:28px 0;border-bottom:2px solid var(--c-text);min-height:180px}
.process-steps .pstep:first-child{padding-top:0}

/* card grids (Fase 6B): service cards, barber cards, rule cards */
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px}
.card{background:var(--c-field);border:2px solid var(--c-text);border-radius:4px;padding:24px;display:flex;flex-direction:column;gap:8px}
.card.featured{border-color:var(--c-signal);box-shadow:0 0 0 2px var(--c-signal)}
.card h3{font-size:20px;font-weight:800}
.card .price{font-size:clamp(24px,3.4vw,32px);font-weight:900}
.card .dur{font-size:14px;color:var(--c-muted);font-weight:700}
.card p{color:var(--c-muted);font-size:15px}
.card .note{display:inline-block;align-self:flex-start;background:var(--c-signal);color:var(--c-on-signal);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:${labelLsCss}em;padding:4px 10px;border-radius:999px}
.card .card-photo{width:100%;height:220px;object-fit:cover;border-radius:4px}
.card .pick{margin-top:auto;padding-top:12px;font-weight:800;font-size:14px;text-transform:uppercase;letter-spacing:${labelLsCss}em}
.card .handles{font-size:14px;color:var(--c-muted)}
.card .stat{font-size:clamp(28px,4vw,40px);font-weight:900;line-height:1.1}
.rules-grid .card.lead{grid-column:1 / -1}
/* proof strip (Fase 11, C1): a horizontal stat strip, not a card grid —
   flex row with a signal rule per stat; wraps on narrow screens */
.proof-strip .strip{display:flex;flex-wrap:wrap;gap:32px;margin-top:8px}
.proof-strip .proof-stat{flex:1 1 200px;min-width:200px;border-left:3px solid var(--c-signal);padding-left:20px}
.proof-strip .proof-stat .stat{font-size:clamp(28px,4vw,40px);font-weight:900;line-height:1.1}
.proof-strip .proof-stat p{color:var(--c-muted);font-size:15px}
.dim-note{display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin-top:32px;font-size:14px;font-weight:800}
.dim-note .dim-track{flex:1;min-width:24px;height:2px;background:var(--c-text);position:relative}
.dim-note .dim-track::before,.dim-note .dim-track::after{content:"";position:absolute;top:-5px;width:2px;height:12px;background:var(--c-text)}
.dim-note .dim-track::before{left:0}
.dim-note .dim-track::after{right:0}
.dim-note .dim-label{letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--c-muted);white-space:nowrap}

/* inside the workshop */
.workshop{background:var(--c-bg)}
.figures{display:grid;grid-template-columns:1.2fr 1fr;gap:24px}
.figures figure{margin:0}
.figures img{width:100%;height:280px;object-fit:cover;border-radius:4px;${selective ? 'transition:transform .5s ease' : ''}}
.figures figure:hover img{transform:scale(1.02)}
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
.mockup-phone{max-width:260px;margin:0 auto;border:14px solid var(--c-text);border-radius:28px;box-shadow:0 12px 32px rgba(0,0,0,.28)}
.mockup-phone .mockup-notch{position:absolute;left:50%;top:0;transform:translateX(-50%);width:96px;height:14px;background:var(--c-text);border-radius:0 0 12px 12px;z-index:2}
.mockup-phone .mockup-btn{position:absolute;width:3px;background:var(--c-text);border-radius:2px;z-index:2}
.mockup-phone .mockup-btn.left1{left:-17px;top:72px;height:32px}
.mockup-phone .mockup-btn.left2{left:-17px;top:124px;height:46px}
.mockup-phone .mockup-btn.right{right:-17px;top:142px;height:64px}
.mockup-phone .mockup-screen{aspect-ratio:390/844}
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

/* Fase 13: "Contoh" badges — fictional illustrations, labelled on the
 * page. Ink text on the light field (the signal orange alone is 2.88:1
 * on white, too low for small text), signal colour only as the border. */
.example-badge{display:inline-block;margin-top:8px;padding:2px 10px;border:1.5px solid var(--c-signal);border-radius:999px;color:var(--c-text);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.example-note{margin-top:12px;font-size:14px;color:var(--c-muted)}

/* case studies (Fase 13) */
.case-studies .cases{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px}
.case{background:var(--c-field);border:2px solid var(--c-text);border-radius:4px;padding:24px}
.case h3{font-size:19px;font-weight:800}
.case-kind{font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--c-muted);margin-top:6px}
.case p{margin-top:10px;font-size:16px;line-height:1.5}
.case-result{font-size:20px;font-weight:900}

/* cta band (Fase 6B) */
.cta-band{background:var(--c-dark);color:var(--c-on-dark);text-align:center}
.cta-band .section-head{margin-left:auto;margin-right:auto;text-align:center}
.cta-band .tagline{margin-top:16px;color:var(--c-on-dark);font-size:15px}
.cta-band .cta-row{margin-top:24px;display:flex;flex-wrap:wrap;gap:14px;justify-content:center}

/* reference grid (Fase 6B): the "Dibangun Dengan" wall */
.refs{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px}
.ref-card{background:var(--c-field);border:2px solid var(--c-text);border-radius:4px;padding:20px}
.ref-card h3{font-size:17px;font-weight:800}
.ref-card .ref-component{font-size:14px;color:var(--c-muted);margin-top:6px}
.ref-card .ref-state{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:${labelLsCss}em;margin-top:10px}
.ref-card a{display:inline-block;margin-top:10px;font-size:13px;word-break:break-all}
.ref-card .ref-icon{display:block;width:24px;height:24px;margin-bottom:10px;color:var(--c-text)}
.ref-card .ref-icon svg{display:block}

/* threejs-signature-scene (Fase 8): one WebGL stage + static fallback image */
.three-stage{position:relative;width:100%;height:70vh;min-height:420px;border-radius:8px;overflow:hidden;background:#14213d}
.three-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.three-stage .three-fallback{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none}
.three-note{font-size:13px;color:var(--c-muted);margin-top:12px}

/* faq — native <details> accordion, no JS (v2.7 proof.faqMin) */
.faq{margin-top:40px;border-top:2px solid var(--c-text);padding-top:24px}
.faq h3{font-size:20px;font-weight:800;margin:0 0 4px}
.faq .lede{color:var(--c-muted);font-size:15px;margin-bottom:8px}
.faq details{border-bottom:2px solid var(--c-text);padding:14px 0}
.faq summary{font-weight:800;font-size:17px;cursor:pointer;min-height:44px;display:flex;align-items:center}
.faq details p{color:var(--c-muted);font-size:15px;margin-top:8px;max-width:62ch}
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

/* hours */
.hours{background:var(--c-surface);color:var(--c-on-dark);padding:56px 0}
.hours-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:48px}
.timetable{width:100%}
.timetable .row{display:flex;align-items:baseline;gap:16px;padding:16px 0;border-bottom:2px solid rgba(255,255,255,.25)}
.timetable .day{font-weight:800;text-transform:uppercase;letter-spacing:${labelLsCss}em}
.timetable .time{margin-left:auto;font-size:clamp(20px,3vw,28px);font-weight:900;font-variant-numeric:tabular-nums}
.timetable .closed .day{color:var(--c-signal-on-surface)}
.timetable .closed .time{color:var(--c-on-dark);text-decoration:line-through}
.address{font-size:18px}
.address .big{font-size:clamp(24px,3.4vw,34px);font-weight:900;line-height:1.2;margin:8px 0 12px}
.maps-link,.contact-block{margin-top:16px;font-size:16px}
.contact-block b{display:block;font-size:14px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase}
/* Hairline paper rule closing the dark hours band (same 2px / 25% paper
   weight as the timetable row separators). */
.hours hr.divider{border:0;border-top:2px solid rgba(255,255,255,.25);margin:36px 0 0;height:0}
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
form.booking{background:var(--c-field);border:2px solid var(--c-text);border-radius:4px;padding:28px}
.field{margin-bottom:20px}
.field label{display:block;font-weight:800;font-size:15px;margin-bottom:6px}
.field select,.field input{width:100%;min-height:48px;font:inherit;padding:10px 12px;border:2px solid var(--c-text);border-radius:4px;background:var(--c-field);color:var(--c-text)}
.field .hint{font-size:13px;color:var(--c-muted);margin-top:4px}
.price-live{display:flex;align-items:baseline;justify-content:space-between;border-top:2px solid var(--c-text);padding-top:16px;margin-bottom:20px}
.price-live .label{font-weight:800;text-transform:uppercase;font-size:14px;letter-spacing:${labelLsCss}em}
.price-live .value{font-size:clamp(26px,3.6vw,36px);font-weight:900}
button.submit{width:100%;min-height:52px;background:var(--c-signal);color:var(--c-on-signal);border:0;border-radius:999px;font:inherit;font-weight:900;text-transform:uppercase;font-size:15px;letter-spacing:${labelLsCss}em;cursor:pointer}
button.submit.wa{background:var(--c-wa);color:var(--c-on-wa)}
button.submit.success{background:var(--c-wa);color:var(--c-on-wa)}
.error-panel,.confirm-panel{border:2px solid var(--c-text);border-radius:4px;padding:18px 20px;margin-bottom:20px;color:var(--c-dark)}
.error-panel{background:#FDECE4}
.error-panel h3,.confirm-panel h3{font-size:17px;margin-bottom:8px}
.error-panel ul{margin:0;padding-left:20px}
.confirm-panel{background:#EAF3E8}
.confirm-panel p{margin-bottom:6px}
.confirm-panel .demo-note,.error-panel .demo-note{color:var(--c-dark)}
.demo-note{font-size:13px;color:var(--c-muted);margin-top:14px}
/* option grids (Fase 6B): service / barber / time-slot pickers */
.opt-group{border:0;margin:0 0 20px;padding:0}
.opt-group legend{font-weight:800;font-size:15px;margin-bottom:8px;padding:0}
.opt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.opt-grid label{position:relative;display:block}
.opt-grid input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.opt-card{display:flex;flex-direction:column;gap:2px;border:2px solid var(--c-text);border-radius:4px;padding:12px 14px;cursor:pointer;font-size:15px;background:var(--c-field);color:var(--c-text);min-height:48px}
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
.summary .sum-row span{color:var(--c-muted);font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:${labelLsCss}em}
.summary .sum-row strong{text-align:right}
.summary .sum-total{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:14px 0 4px}
.summary .sum-total strong{font-size:clamp(26px,3.6vw,34px);font-weight:900}
.meter-wrap{margin-top:14px}
.meter-label{font-size:13px;color:var(--c-muted)}
.meter{height:8px;background:var(--c-muted);opacity:.35;border-radius:99px;margin-top:8px;overflow:hidden}
.meter i{display:block;height:100%;width:0;background:var(--c-signal);border-radius:99px;transition:width .3s ease}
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
footer{background:var(--c-dark);color:var(--c-on-dark);padding:56px 0 32px}
footer .cols{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:32px}
footer h3{font-size:14px;font-weight:800;letter-spacing:${labelLsCss}em;text-transform:uppercase;color:var(--c-on-dark);margin-bottom:12px}
footer p,footer li{font-size:15px;color:var(--c-on-dark)}
footer ul{list-style:none;margin:0;padding:0}
footer li{margin-bottom:6px}
footer .credits{margin-top:40px;padding-top:20px;border-top:1px solid var(--c-surface);font-size:13px;color:var(--c-on-dark)}
footer .credits .built-with{margin-top:12px}
footer .credits a{color:var(--c-on-dark);text-decoration:underline}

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
  section{padding:56px 0}
  /* Fase 6C: the generic section padding (56px top) is dead space above the
     mobile photo band — the photo must sit directly under the header, or the
     hero CTA falls below the 844px fold (Pilot 1 v1: CTA top 894px). */
  .hero{padding-top:0}
  .hero-photo{position:relative;width:100%;height:18vh}
  .hero-badge{bottom:48px}
  .hero-photo::after{background:linear-gradient(180deg,rgba(${theme.darkRgb},0) 60%,var(--c-dark) 100%)}
  .hero .wrap{padding-top:20px;padding-bottom:20px}
  .hero h1{margin-top:8px}
  .hero-time{margin-top:8px}
  .hero-sub{margin-top:6px}
  .hero-facts{margin-top:8px;font-size:14px;gap:8px 16px}
  .hero-cta{margin-top:16px;gap:10px}
  .hero-cta .cta{padding:8px 18px}
  /* Fase 12 scaffolds on mobile: narrative keeps text first (photo band
     below, shorter than desktop); proof-first keeps its compact hero. */
  .scaffold-narrative .hero-photo{height:26vh}
  .scaffold-proof-first .hero .wrap{padding-top:16px;padding-bottom:16px}
  .strip{padding:4px 16px;font-size:12px}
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
}`;
}

// ------------------------------------------------------------------ JS ---

/** Booking + open/closed pill script, parameterised by the content pack. */
function bookingScript(content, contract) {
  const hours = content.hours ?? {};
  const closedDayIndex = Number.isInteger(hours.closedDayIndex) ? hours.closedDayIndex : 0;
  const timezone = content.timezone ?? 'Asia/Jakarta';
  const address = content.business?.address ?? '';
  const closedDayName = (hours.rows ?? []).find((r) => r.closed)?.day ?? 'Minggu';
  const weekdayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][closedDayIndex] ?? 'Sun';
  // closedDayIndex -1 (Arunika, Pilot 1): no closed day at all — the pill
  // must never claim a closure. openHour 0 with closeHour >= 24 is a
  // 24-hour service. (Pilot 1 compiler fix, 2026-12-11.)
  // Fase 8: content.hours.pillText (a literal status string) overrides the
  // computed open/closed text — a proof site has no opening hours, so the
  // pill must never invent "Buka 08.00 hari ini" from default hours.
  const pillText = typeof hours.pillText === 'string' && hours.pillText.length > 0 ? hours.pillText : null;
  const neverClosed = closedDayIndex === -1;
  const alwaysOpen = neverClosed && (hours.openHour ?? 8) === 0 && (hours.closeHour ?? 17) >= 24;
  const closedCheck = neverClosed ? 'false' : closedDayIndex === 0 ? 'n.day === "Sun"' : `n.day === "${weekdayShort}"`;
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
    if (${alwaysOpen}) text = "Buka sekarang — 24 jam";
    else if (${closedCheck}) text = "Tutup hari ini — buka Senin 08.00";
    else if (n.hour < ${hours.openHour ?? 8}) text = "Buka ${String(hours.openHour ?? 8).padStart(2, '0')}.00 hari ini";
    else if (n.hour < ${hours.closeHour ?? 17}) text = "Buka sekarang — tutup ${hours.closeHour ?? 17}.00";
    else if (n.day === "Sat" && ${closedDayIndex} !== -1) text = "Tutup — buka Senin 08.00";
    else if (${closedDayIndex} === -1) text = "Tutup — buka besok ${String(hours.openHour ?? 8).padStart(2, '0')}.00";
    else text = "Tutup — buka besok 08.00";
    pill.textContent = text;
  }
  setPill();
`;
  // ---- generic booking form (Fase 6B): content.booking drives the form.
  // Service / barber / time-slot option grids, a live summary with a
  // completeness meter, and a WhatsApp handoff when content.booking
  // names a waNumber. No Roda Pagi drop-off language anywhere here.
  const booking = content.booking;
  if (booking) {
    const services = (content.services?.flat ?? []).map((it) => ({
      name: it.name,
      price: Number(String(it.price ?? '').replace(/[^0-9]/g, '')) || 0,
      durationMin: Number(it.durationMin) || 0,
    }));
    const waNumber = typeof booking.waNumber === 'string' ? booking.waNumber.replace(/[^0-9]/g, '') : '';
    const sameDayCutoff = typeof booking.sameDayCutoff === 'string' ? booking.sameDayCutoff : null;
    const cutoffHour = sameDayCutoff ? Number(String(sameDayCutoff).split('.')[0]) : null;
    const defaultDateToday = booking.defaultDateToday === true;
    const businessName = content.business?.name ?? '';
    const demoNote = booking.demoNote ?? '';
    const summaryNote = booking.summaryNote ?? '';
    return `<script>
(function(){
  "use strict";
  var fmtIDR = new Intl.NumberFormat("id-ID");
  function rp(n){ return "Rp" + fmtIDR.format(n); }
  function fmtDate(d){
    return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  }
  var SERVICES = ${JSON.stringify(services)};
${pillBlock}
  // ---- live summary + completeness meter ----
  var form = document.getElementById("bookingForm");
  if (!form) return;
  var nama = document.getElementById("nama");
  var tanggal = document.getElementById("tanggal");
  var errorPanel = document.getElementById("errorPanel");
  var errorList = document.getElementById("errorList");
  var confirmPanel = document.getElementById("konfirmasi");
  var confirmText = document.getElementById("confirmText");
  var sumService = document.getElementById("sum-service");
  var sumBarber = document.getElementById("sum-barber");
  var sumDate = document.getElementById("sum-date");
  var sumTime = document.getElementById("sum-time");
  var sumDuration = document.getElementById("sum-duration");
  var sumTotal = document.getElementById("sum-total");
  var meterFill = document.getElementById("meter-fill");
  var meterLabel = document.getElementById("meter-label");

  function checkedValue(name){
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }
  function serviceData(){
    var v = checkedValue("layanan");
    for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].name === v) return SERVICES[i];
    return { name: "", price: 0, durationMin: 0 };
  }
  function nextWorkingDay(from){
    var d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    do { d.setDate(d.getDate() + 1); } while (d.getDay() === ${closedDayIndex});
    return d;
  }
  function updateSummary(){
    var svc = serviceData();
    var barber = checkedValue("barber");
    var time = checkedValue("jam");
    var dateVal = tanggal.value;
    var dateObj = dateVal ? new Date(dateVal + "T12:00:00") : null;
    var name = nama.value.trim();
    if (sumService) sumService.textContent = svc.name || "—";
    if (sumBarber) sumBarber.textContent = barber || "—";
    if (sumDate) sumDate.textContent = (dateObj && !isNaN(dateObj.getTime())) ? fmtDate(dateObj) : "—";
    if (sumTime) sumTime.textContent = time ? time + " WIB" : "—";
    if (sumDuration) sumDuration.textContent = svc.durationMin ? svc.durationMin + " menit" : "—";
    if (sumTotal) sumTotal.textContent = rp(svc.price);
    var filled = [svc.name, barber, dateVal, time, name].filter(Boolean).length;
    if (meterFill) {
      meterFill.style.width = (filled / 5 * 100) + "%";
      meterFill.classList.toggle("full", filled === 5);
    }
    if (meterLabel) {
      if (filled === 5) meterLabel.textContent = "Semua data lengkap — tinggal tekan kirim.";
      else {
        var missing = !name ? "nama kamu" : !dateVal ? ${JSON.stringify((content.form?.dateLabel ?? 'Tanggal kunjungan').toLowerCase())} : !time ? "jam" : !barber ? "barber" : "layanan";
        meterLabel.textContent = filled + " dari 5 data terisi — isi " + missing + " untuk bisa kirim booking.";
      }
    }
  }
  form.addEventListener("change", updateSummary);
  nama.addEventListener("input", updateSummary);
  // Pick links (service / barber cards): check the matching radio and
  // refresh the summary. No preventDefault — the anchor still navigates
  // to the form.
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("a[data-pick-service], a[data-pick-barber]") : null;
    if (!t) return;
    var svc = t.getAttribute("data-pick-service");
    var barb = t.getAttribute("data-pick-barber");
    if (svc) { var r = form.querySelector('input[name="layanan"][value="' + svc + '"]'); if (r) r.checked = true; }
    if (barb) { var r2 = form.querySelector('input[name="barber"][value="' + barb + '"]'); if (r2) r2.checked = true; }
    updateSummary();
  });
  ${defaultDateToday ? `  var today = new Date();
  var iso = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  tanggal.min = iso;
  if (!tanggal.value) tanggal.value = iso;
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
    var svc = serviceData();
    var barber = checkedValue("barber");
    var time = checkedValue("jam");
    var name = nama.value.trim();
    var dateVal = tanggal.value;
    var dateObj = null;
    if (!svc.name) msgs.push("Layanan belum dipilih.");
    if (!barber) msgs.push("Barber belum dipilih.");
    if (!name) msgs.push("Nama pemesan belum diisi.");
    if (!dateVal) {
      msgs.push("Tanggal belum dipilih.");
    } else {
      dateObj = new Date(dateVal + "T12:00:00");
      if (isNaN(dateObj.getTime())) {
        msgs.push("Tanggal tidak valid.");
      } else if (dateObj.getDay() === ${closedDayIndex}) {
        msgs.push("Kami tutup hari ${escapeHtml(closedDayName)} — pilih hari lain.");
      }
    }
    if (!time) msgs.push("Jam belum dipilih.");
    if (msgs.length) { showErrors(msgs); return; }
    var today = new Date();
    var todayStr = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    var jakartaHour = nowLocal().hour;
    var note;
    if (dateVal === todayStr && ${cutoffHour === null ? 'false' : `jakartaHour >= ${cutoffHour}`}) {
      note = "Dipotong " + fmtDate(nextWorkingDay(today)) + " (hari kerja berikutnya).";
    } else if (dateVal === todayStr) {
      note = "Dipotong hari ini.";
    } else {
      note = "Dipotong pada tanggal tersebut.";
    }
    ${waNumber ? `    var lines = [
      "Halo ${escapeHtml(businessName)}, saya mau booking.",
      "",
      "Nama: " + name,
      "Layanan: " + svc.name + " (" + rp(svc.price) + ", " + svc.durationMin + " menit)",
      "Barber: " + barber,
      "Tanggal: " + fmtDate(dateObj),
      "Jam: " + time + " WIB",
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
    confirmText.textContent = svc.name + " — " + rp(svc.price) + ", " + fmtDate(dateObj) + " pukul " + time + ". " + note;
    errorPanel.hidden = true;
    confirmPanel.hidden = false;
    confirmPanel.focus();
` : `    confirmText.textContent = svc.name + " — " + rp(svc.price) + ", " + fmtDate(dateObj) + " pukul " + time + ". " + note + " ${escapeHtml(summaryNote)}";
    errorPanel.hidden = true;
    confirmPanel.hidden = false;
    confirmPanel.focus();
`}  });
})();
</script>`;
  }

  // ---- legacy path (Roda Pagi): service select + drop-off date + name.
  // Kept byte-identical on purpose: the golden example's form is a select,
  // and its confirm language ("Dikerjakan…", "Drop-off di…") belongs to
  // that business, not to the generic form above.
  return `<script>
(function(){
  "use strict";
  var fmtIDR = new Intl.NumberFormat("id-ID");
  function rp(n){ return "Rp" + fmtIDR.format(n); }
  function fmtDate(d){
    return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  }
${pillBlock}
  // ---- live price ----
  var layanan = document.getElementById("layananSelect");
  var hargaLive = document.getElementById("hargaLive");
  function updatePrice(){
    if (!layanan || !hargaLive) return;
    var opt = layanan.options[layanan.selectedIndex];
    var price = opt ? parseInt(opt.getAttribute("data-price") || "0", 10) : 0;
    hargaLive.textContent = rp(price);
  }
  if (layanan) { layanan.addEventListener("change", updatePrice); updatePrice(); }

  // ---- booking ----
  var form = document.getElementById("bookingForm");
  if (!form) return;
  var nama = document.getElementById("nama");
  var tanggal = document.getElementById("tanggal");
  var errorPanel = document.getElementById("errorPanel");
  var errorList = document.getElementById("errorList");
  var confirmPanel = document.getElementById("konfirmasi");
  var confirmText = document.getElementById("confirmText");

  function nextWorkingDay(from){
    var d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    do { d.setDate(d.getDate() + 1); } while (d.getDay() === ${closedDayIndex});
    return d;
  }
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
    var opt = layanan.options[layanan.selectedIndex];
    var service = opt ? opt.value : "";
    var price = opt ? parseInt(opt.getAttribute("data-price") || "0", 10) : 0;
    if (!service) msgs.push("Layanan belum dipilih.");
    if (!nama.value.trim()) msgs.push("Nama pemesan belum diisi.");
    var dateVal = tanggal.value;
    var dateObj = null;
    if (!dateVal) {
      msgs.push("Tanggal drop-off belum dipilih.");
    } else {
      dateObj = new Date(dateVal + "T12:00:00");
      if (isNaN(dateObj.getTime())) {
        msgs.push("Tanggal drop-off tidak valid.");
      } else if (dateObj.getDay() === ${closedDayIndex}) {
        msgs.push("Kami tutup hari ${escapeHtml(closedDayName)} — pilih hari lain.");
      }
    }
    if (msgs.length) { showErrors(msgs); return; }
    var today = new Date();
    var todayStr = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    var jakartaHour = nowLocal().hour;
    var note;
    if (dateVal === todayStr) {
      note = jakartaHour < 10
        ? "Dikerjakan hari ini."
        : "Dikerjakan " + fmtDate(nextWorkingDay(today)) + " (hari kerja berikutnya).";
    } else {
      note = "Dikerjakan pada tanggal tersebut.";
    }
    confirmText.textContent = service + " — " + rp(price) + ", " + fmtDate(dateObj) + ". " + note + " Drop-off di ${escapeHtml(address)}. Bayar di toko setelah selesai.";
    errorPanel.hidden = true;
    confirmPanel.hidden = false;
    confirmPanel.focus();
  });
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
  const loadInMs = m.heroLoadInMs ?? 900;
  const parallaxPct = m.parallaxPct ?? 0;
  const oversizePct = m.parallaxOversizePct ?? 0;
  const duration = 0.55;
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

  /* Hero load-in: text staggers up, photo settles from a slight zoom. */
  gsap.from('.hero .kicker, .hero h1, .hero-time, .hero-sub, .hero-facts, .hero-cta',
    { y: 18, opacity: 0, duration: ${duration}, stagger: ${stagger.toFixed(2)}, ease: 'power3.out', clearProps: 'all' });
${parallaxBlock}

  /* Scroll reveals: one per section element, once, then the inline styles are cleared
     so the final state is exactly the authored CSS. */
  gsap.utils.toArray('.reveal').forEach(function (el) {
    gsap.from(el, { y: 24, opacity: 0, duration: 0.6, ease: 'power2.out', clearProps: 'all',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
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
  const hasWordmark = patterns.includes('monument-wordmark-hero');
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
${hasPin ? `    if (window.gsap && window.ScrollTrigger && window.matchMedia('(min-width: 1021px)').matches) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.to(wm, { scale: 0.3, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=60%', pin: true, pinType: 'transform', scrub: true, anticipatePin: 1, invalidateOnRefresh: true } });
    } else {` : ''}      var hero = wm.closest(".hero");
      var ticking = false;
      var update = function () {
        ticking = false;
        var r = hero.getBoundingClientRect();
        var progress = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
        wm.style.transform = "scale(" + (1 - 0.7 * progress).toFixed(3) + ")";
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
    (d?.kind === 'font' || d?.kind === 'css') && typeof d?.url === 'string' && d.url.length > 0);
  if (deps.length === 0) return '';
  return deps.map((d) => `<link rel="stylesheet" href="${d.url}">`).join('\n');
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
function renderWebglSection(ctx, section) {
  const fallbackSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='700'%3E%3Crect width='1200' height='700' fill='%2314213d'/%3E%3Cg fill='none' stroke='%23c96f4a' stroke-width='10'%3E%3Ccircle cx='600' cy='350' r='220'/%3E%3Ccircle cx='600' cy='350' r='150'/%3E%3Ccircle cx='600' cy='350' r='80'/%3E%3C/g%3E%3Ccircle cx='600' cy='350' r='26' fill='%23e8a33d'/%3E%3C/svg%3E";
  return `  <!-- ${section.name.toUpperCase()}: threejs-signature-scene -->
  <section class="webgl" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="three-stage">
        <canvas id="three-canvas" data-webgl="threejs" aria-hidden="true"></canvas>
        <img class="three-fallback" id="three-fallback" data-webgl-fallback alt="Simpul torus statis — fallback bila WebGL tidak jalan" src="${fallbackSvg}">
      </div>
      <p class="three-note" id="three-note">Status 3D: memuat…</p>
    </div>
  </section>`;
}

function webglScript(contract) {
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  if (contract.motion?.webgl?.library !== 'threejs' || !patterns.includes('threejs-signature-scene')) return '';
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
  // Fase 8 scroll fix: lazy-init + pause when offscreen. The old script
  // imported three.js at page load and rendered every frame forever, even
  // with the stage ~4900px below the fold — measured: rotation kept
  // advancing 0.4 rad/s at scrollY 0, ~80ms main-thread longtask per frame
  // on SwiftShader plus a ~4.9s load-time task, and on a real phone the loop
  // still burns CPU/GPU/battery for a scene nobody sees while Lenis is
  // already OFF on touch. The scene now inits only when the stage nears the
  // viewport (IntersectionObserver, 600px rootMargin so it is live before
  // the user sees it) and the rAF loop stops while it is offscreen.
  // Rotation time is accumulated from rAF timestamps (capped 50ms/frame)
  // instead of THREE.Clock, so pausing cannot make the torus jump on resume.
  var renderer = null, scene = null, camera = null, knot = null;
  var started = false, stopped = false, visible = false, rafId = 0;
  // Fase 11: probe WebGL availability EAGERLY at load (cheap throwaway
  // canvas, no import, no render loop) — a browser without WebGL must see
  // the static fallback immediately, not only after scrolling to the stage
  // (the v2.5 gate checks the fallback with WebGL disabled at load, and
  // the lazy observer below never fires without a scroll). Scene init
  // itself stays lazy; only the availability decision moves to load time.
  var earlyProbe = document.createElement("canvas");
  var earlyGl = null;
  try { earlyGl = earlyProbe.getContext("webgl2") || earlyProbe.getContext("webgl"); } catch (e) { earlyGl = null; }
  if (!earlyGl) { stopped = true; showFallback("WebGL tidak tersedia di browser ini — fallback statis"); return; }
  var simTime = 0, lastNow = 0;
  var loop = function (now) {
    rafId = 0;
    if (lastNow) simTime += Math.min(now - lastNow, 50) / 1000;
    lastNow = now;
    knot.rotation.x = simTime * 0.25; knot.rotation.y = simTime * 0.4;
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
    // Fase 8: probe WebGL BEFORE importing three.js — when the context cannot
    // be created, THREE.WebGLRenderer logs its own console error before
    // throwing, and the v2.5 fallback gate requires zero JS errors. Probing
    // with a throwaway canvas fails silently, so the fallback shows cleanly.
    var probe = document.createElement("canvas");
    var probeGl = null;
    try { probeGl = probe.getContext("webgl2") || probe.getContext("webgl"); } catch (e) { probeGl = null; }
    if (!probeGl) { stopped = true; showFallback("WebGL tidak tersedia di browser ini — fallback statis"); return; }
    import("./vendor/three.module.js").then(function (THREE) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x14213d);
        camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
        camera.position.set(0, 0, 7);
        scene.add(new THREE.AmbientLight(0xffffff, 0.7));
        var dir = new THREE.DirectionalLight(0xf4ead9, 1.6); dir.position.set(3, 4, 5); scene.add(dir);
        knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(1.15, 0.38, 220, 36),
          new THREE.MeshStandardMaterial({ color: 0xc96f4a, metalness: 0.35, roughness: 0.4 }));
        scene.add(knot);
        var size = function () {
          var r = canvas.parentElement.getBoundingClientRect();
          renderer.setSize(r.width, r.height, false);
          camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
        };
        window.addEventListener("resize", size); size();
        window.__ades3d.ready = true;
        if (note) note.textContent = "Status 3D: live — Three.js 0.187.0, torus knot berputar.";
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
        zoom: !reduced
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

function sectionHead(ctx, section, { center = false, skipSub = false } = {}) {
  const { contract, content } = ctx;
  const h2 = content.headlines?.[section.name];
  if (!h2) ctx.placeholders.push(`H2 headline for section "${section.name}" (not specified by contract v2.7)`);
  const dark = ctx.onDark ? '' : ' kicker-dark';
  const parts = [
    `      <div class="section-head${center ? ' center' : ''}${ctx.rv()}">`,
    `        <p class="kicker${dark}">${escapeHtml(section.kicker)}</p>`,
    `        <h2 id="${sectionId(section)}-title">${h2 ? escapeHtml(h2) : 'TODO: headline'}</h2>`,
  ];
  if (!skipSub) parts.push(`        <p>${escapeHtml(section.sub)}</p>`);
  parts.push('      </div>');
  return parts.join('\n');
}

function renderHero(ctx) {
  const { contract, content } = ctx;
  const hero = contract.hero ?? {};
  const sections = contract.sections ?? [];
  const heroSection = sections.find((s) => s.layoutPattern === 'hero') ?? sections[0] ?? {};
  const lines = hero.h1Lines ?? [];
  const hl = hero.highlightedLine ?? 0;
  const actionIdx = h1ActionLineIndex(hero);
  // Fase 6B: only the highlighted line (highlightColor) and the LAST line
  // (actionColor) are coloured; every other line is plain hero text.
  const h1Html = lines.map((line, i) => {
    const cls = i === hl ? 'line lead' : (i === actionIdx ? 'line hl' : 'line');
    return `<span class="${cls}">${escapeHtml(line)}</span>`;
  }).join('<br>\n        ');
  const photo = (contract.imagery ?? []).find((im) => im.role === 'hero') ?? {};
  const alt = content.heroAlt ?? hero.photo?.evidence ?? '';
  const caption = content.heroPhotoCaption ?? 'Foto ilustrasi berlisensi.';
  const [big, ...unitParts] = String(hero.liveStatus ?? '').split(/\s+/);
  const unit = unitParts.join(' ');
  const facts = Array.isArray(content.heroFacts) && content.heroFacts.length > 0
    ? content.heroFacts
    : String(hero.evidence ?? '').split('·').map((s) => s.trim()).filter(Boolean);
  const factsHtml = facts.map((f) => `<span>${f}</span>`).join('');
  const statusInitial = content.statusPillInitial ?? 'Memeriksa jam buka…';
  const sub = content.heroSub ?? heroSection.sub ?? '';
  const scrub = (contract.motion?.patterns ?? []).some((p) => /scrub/.test(p.pattern ?? '')) ? ' data-scrub' : '';
  // A declared pin pattern (e.g. pinned-hero-chapter) pins the hero: the
  // marker goes on the pinned element itself, exactly one per budget.
  const pin = (contract.motion?.patterns ?? []).some((p) => /pin/.test(p.pattern ?? '')) ? ' data-pin' : '';
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  // Monument wordmark (Senja): the visible H1 is the giant wordmark; the
  // text H1 is visually hidden. Wordmark = last word of the short name.
  const hasWordmark = patterns.includes('monument-wordmark-hero');
  const shortName = content.business?.shortName ?? content.business?.name ?? '';
  const wordmark = shortName.split(/\s+/).filter(Boolean).pop() ?? '';
  // Annotated hero photo (Senja): eye-toggle + dots/labels over the photo.
  const anno = content.heroAnnotations ?? {};
  const dots = Array.isArray(anno.dots) ? anno.dots : [];
  const hasAnno = patterns.includes('annotated-hero-photo') && dots.length > 0;
  const annoHtml = hasAnno ? `
      <button class="eye-toggle" id="anno-toggle" type="button" aria-pressed="false" aria-controls="hero-anno" aria-label="${escapeAttr(anno.toggleLabel ?? 'Lihat anotasi foto')}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/></svg></button>
      <div class="hero-anno" id="hero-anno" aria-hidden="true" hidden>${dots.map((d) => `
        <span class="anno-dot" style="left:${Number(d.x)}%;top:${Number(d.y)}%"></span>
        <span class="anno-label" style="left:${Number(d.x)}%;top:${Number(d.y)}%">${escapeHtml(d.label)}</span>`).join('')}
      </div>` : '';
  const badgeHtml = content.heroBadge
    ? `\n      <p class="hero-badge">${escapeHtml(content.heroBadge)}</p>` : '';
  return `  <!-- HERO: full-bleed photo field, ink panel overlapping the photo edge -->
  <section class="hero" aria-labelledby="hero-title"${pin}>
    <figure class="hero-photo">
      <img src="${escapeAttr(hero.visualAssetPath ?? photo.localFile ?? '')}" alt="${escapeAttr(alt)}" width="${cropDims(photo).width}" height="${cropDims(photo).height}" fetchpriority="high"${scrub}>${annoHtml}
      <figcaption>${escapeHtml(caption)}</figcaption>${badgeHtml}
    </figure>
    <div class="wrap">
      <p class="kicker">${escapeHtml(heroSection.kicker ?? '')}</p>
      <h1 id="hero-title"${hasWordmark ? ' class="visually-hidden"' : ''}>
        ${h1Html}
      </h1>${hasWordmark ? `
      <p class="hero-wordmark" aria-hidden="true">${escapeHtml(wordmark.toUpperCase())}</p>` : ''}
      <div class="hero-time" aria-label="${escapeAttr(hero.liveStatus ?? '')}">
        <span class="big">${escapeHtml(big)}</span><span class="unit">${escapeHtml(unit)}</span>
      </div>
      <p class="hero-sub">${escapeHtml(sub)}</p>
      <p class="hero-facts">${factsHtml}<span class="status" id="statusPill" role="status">${escapeHtml(statusInitial)}</span></p>
      <div class="hero-cta">
        <a class="cta btn" href="${escapeAttr(hero.primaryCTA?.destination ?? '#pesan')}">${escapeHtml(hero.primaryCTA?.label ?? 'Booking')}</a>
        ${hero.secondaryCTA ? `<a class="ghost" href="${escapeAttr(hero.secondaryCTA.destination)}">${escapeHtml(hero.secondaryCTA.label)}</a>` : ''}
      </div>
    </div>
  </section>`;
}

/** Marquee handoff band (Arunika): hero.handoff.kind === 'marquee'. */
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
  return `  <!-- ${section.name.toUpperCase()}: price board -->
  <section class="services" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
${groupsHtml || `      ${TODO(`service rows for "${section.name}"`)}`}
      <a class="btn" href="${ctx.orderHref}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking servis')}</a>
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
  <section class="steps on-dark" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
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

/**
 * Card grid (Fase 6B) — one renderer for layoutPattern "card-grid", with
 * the kind picked from the content pack, not from the site:
 * - "Kenapa"-style rule cards when content.kenapa exists (first card is
 *   the lead: it spans the row and carries a concrete stat);
 * - barber cards when content.barbers exists and the section names barbers;
 * - service cards otherwise (content.services.flat).
 * A card-grid section with none of that data renders a TODO, never
 * invented cards.
 */
function renderCardGrid(ctx, section) {
  const { content, contract } = ctx;
  const name = String(section.name ?? '').toLowerCase();
  // Service cards need descriptions, which live on the GROUPED items
  // (content.services.groups[].items[].desc); the flat list only carries
  // name/price/duration for the form.
  const grouped = (content.services?.groups ?? []).flatMap((g) => g.items ?? []);
  const flat = grouped.length > 0 ? grouped : (content.services?.flat ?? []);
  const priceNum = (it) => Number(String(it.price ?? '').replace(/[^0-9]/g, '')) || 0;

  if (content.kenapa && /kenapa|pilih|mengapa|why/.test(name)) {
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

  if (content.barbers && /barber|team|staf|staff/.test(name)) {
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
  if (Array.isArray(content.proofStrip) && (/bukti|proof/i.test(name) || section.layoutPattern === 'proof-strip')) {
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

  if (flat.length > 0) {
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
      <p class="dim-note${ctx.rv()}"><span>${escapeHtml(min.price)} · ${escapeHtml(min.name)}</span><span class="dim-track" aria-hidden="true"></span><span class="dim-label">${escapeHtml(label)}</span><span class="dim-track" aria-hidden="true"></span><span>${escapeHtml(max.name)} · ${escapeHtml(max.price)}</span></p>`;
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
    const outcome = t.outcome ? `\n          <span class="outcome">${escapeHtml(t.outcome)}</span>` : '';
    return `        <figure class="quote${ctx.rv()}">
          <blockquote>&ldquo;${escapeHtml(t.quote)}&rdquo;</blockquote>
          <figcaption><b>${escapeHtml(t.name)}</b>${who ? ` &middot; ${escapeHtml(who)}` : ''}${badge}${outcome}</figcaption>
        </figure>`;
  }).join('\n');
  const noteHtml = hasExample
    ? `\n      <p class="example-note">Testimoni di bawah ini adalah contoh ilustrasi &mdash; bukan kata-kata klien nyata.</p>` : '';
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
          ${c.result ? `<p class="case-result">${escapeHtml(c.result)}</p>` : ''}
          ${c.example === true ? `<p><span class="example-badge">Studi kasus contoh &mdash; ilustrasi, bukan klien nyata</span></p>` : ''}
        </article>`).join('\n');
  const noteHtml = hasExample
    ? `\n      <p class="example-note">Studi kasus di bawah ini adalah contoh ilustrasi &mdash; bukan hasil klien nyata.</p>` : '';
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
  <section class="cta-band on-dark" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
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
function iconSvg(name) {
  const paths = LUCIDE_ICONS[name];
  if (!paths) return '';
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
    if (typeof r.icon === 'string' && r.icon.length > 0 && !icon) ctx.placeholders.push(`icon "${r.icon}" for "${r.name}" is not in the Lucide map — no icon emitted`);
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

/** Shared <details> accordion items for the FAQ (Fase 10). Used by
 * renderFaq (contracts with a dedicated 'faq' section) and by
 * renderGallery as a LEGACY fallback: contracts without an 'faq' section
 * (e.g. the Roda Pagi golden contract) still get their FAQ inside the
 * gallery, exactly as v4 rendered it — dropping it silently broke the
 * golden-structure test (0 <details> instead of 5). The placeholder for
 * a short FAQ list is pushed once, by whichever renderer runs. */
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
      return `        <details>
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>`;
    }
    return `        <details>
          <summary>TODO: pertanyaan ${i + 1}</summary>
          <p>TODO: jawaban dari brief.</p>
        </details>`;
  }).join('\n');
}

function renderGallery(ctx, section) {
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
  // Legacy FAQ: only when the contract has NO dedicated 'faq' section.
  // Contracts with one (Pilot 1 v5) render the FAQ there instead — never
  // twice. Without this fallback the golden contract loses its FAQ.
  const hasFaqSection = (contract.sections ?? []).some((s) => s.layoutPattern === 'faq');
  const legacyFaqHtml = hasFaqSection ? '' : `
      <div class="faq" id="faq">
        <h3>${escapeHtml(gallery.title ?? 'Yang perlu kamu tahu.')}</h3>
        <p class="lede">${escapeHtml(gallery.lede ?? 'Jawaban singkat tentang layanan, harga, dan aturan booking.')}</p>
${faqDetailsHtml(ctx)}
      </div>`;
  return `  <!-- ${section.name.toUpperCase()}: proof gallery — PhotoSwipe lightbox + Flowbite device mockups -->
  <section class="workshop" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section, { skipSub: true })}
      <hr class="divider" aria-hidden="true">
      <p>${escapeHtml(intro)}</p>
      <div class="figures">
${figuresHtml || `        ${TODO(`gallery figures for "${section.name}"`)}`}
      </div>${legacyFaqHtml}
    </div>
  </section>`;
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
  <section class="hours on-dark" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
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
      <a class="btn" href="${ctx.orderHref}">${escapeHtml(contract.hero?.primaryCTA?.label ?? 'Booking servis')}</a>
    </div>
  </section>`;
}

function renderForm(ctx, section) {
  const { content, contract } = ctx;
  const form = content.form ?? {};
  const services = content.services?.groups ?? [];
  const flat = content.services?.flat ?? services.flatMap((g) => g.items ?? []);
  const rules = (form.rules ?? []).map((r) => `            <li>${r}</li>`).join('\n');
  const miniHours = (form.miniHours ?? []).map((r) => r.closed
    ? `            <div class="row"><span>${escapeHtml(r.label)}</span><span class="closed">${escapeHtml(r.value)}</span></div>`
    : `            <div class="row"><span>${escapeHtml(r.label)}</span><span><b>${escapeHtml(r.value)}</b></span></div>`).join('\n');
  const submitLabel = form.submitLabel ?? contract.hero?.primaryCTA?.label ?? 'Booking servis';

  // ---- generic form (Fase 6B): content.booking drives option grids, a
  // live summary + meter, and a WhatsApp handoff when waNumber is set.
  // Without content.booking the legacy Roda Pagi form below is used.
  if (content.booking) {
    const booking = content.booking;
    // The rules live in the summary note in both originals (same facts:
    // last slot, closed day, same-day cutoff, pay at the shop), so the
    // separate rules list is only rendered when there is no summary note —
    // otherwise the same facts would appear twice in one section.
    const rulesHtml = booking.summaryNote ? '' : `
          <ul>
${rules || `            <li>${TODO('booking rules')}</li>`}
          </ul>`;
    const serviceOpts = flat.map((it, i) => {
      const dur = it.durationMin ? ` · ${Number(it.durationMin)} menit` : '';
      return `              <label><input type="radio" name="layanan" value="${escapeAttr(it.name)}"${i === 0 ? ' checked' : ''}><span class="opt-card"><b>${escapeHtml(it.name)}</b><span>${escapeHtml(it.price)}${escapeHtml(dur)}</span></span></label>`;
    }).join('\n');
    const barbers = content.barbers ?? [];
    const anyLabel = booking.anyBarberLabel ?? null;
    const barberOpts = barbers.map((b, i) => {
      const initial = String(b.name ?? '').trim().charAt(0).toUpperCase();
      return `              <label><input type="radio" name="barber" value="${escapeAttr(b.name)}"${i === 0 && !anyLabel ? ' checked' : ''}><span class="opt-card"><b>${escapeHtml(initial)} · ${escapeHtml(b.name)}</b><span>${escapeHtml(b.specialty)}</span></span></label>`;
    }).join('\n');
    const anyOpt = anyLabel
      ? `              <label><input type="radio" name="barber" value="${escapeAttr(anyLabel)}" checked><span class="opt-card"><b>${escapeHtml(anyLabel)}</b><span>Yang sedang kosong</span></span></label>\n` : '';
    const slots = Array.isArray(booking.slots) ? booking.slots : [];
    const defaultSlot = booking.defaultSlot ?? slots[0] ?? '';
    const slotOpts = slots.map((s) => `              <label><input type="radio" name="jam" value="${escapeAttr(s)}"${s === defaultSlot ? ' checked' : ''}><span class="opt-card">${escapeHtml(s)}</span></label>`).join('\n');
    const waNumber = typeof booking.waNumber === 'string' && booking.waNumber.replace(/[^0-9]/g, '');
    const formInner = `
          <div class="error-panel" id="errorPanel" tabindex="-1" hidden>
            <h3>Belum lengkap</h3>
            <ul id="errorList"></ul>
          </div>
          <div class="confirm-panel" id="konfirmasi" tabindex="-1" hidden>
            <h3 id="confirmTitle">Booking tercatat (demo)</h3>
            <p id="confirmText"></p>
            <p class="demo-note">${escapeHtml(booking.demoNote ?? 'Ini demo — tidak ada data yang dikirim atau disimpan di mana pun.')}</p>
          </div>
          <fieldset class="opt-group">
            <legend>1 · Pilih Layanan</legend>
            <div class="opt-grid">
${serviceOpts}
            </div>
          </fieldset>
          <fieldset class="opt-group">
            <legend>2 · Pilih Barber</legend>
            <div class="opt-grid">
${anyOpt}${barberOpts}
            </div>
          </fieldset>
          <div class="field">
            <label for="tanggal">3 · ${escapeHtml(form.dateLabel ?? 'Tanggal kunjungan')}</label>
            <input id="tanggal" name="tanggal" type="date">
            <p class="hint">${escapeHtml(form.dateHint ?? '')}</p>
          </div>
          <fieldset class="opt-group">
            <legend>4 · Jam</legend>
            <div class="opt-grid slots-grid">
${slotOpts}
            </div>
          </fieldset>
          <div class="field">
            <label for="nama">5 · Nama kamu</label>
            <input id="nama" name="nama" type="text" autocomplete="name" placeholder="Nama Anda">
          </div>
          <button class="submit${waNumber ? ' wa' : ''}" type="submit">${escapeHtml(submitLabel)}</button>
          ${waNumber ? `<p class="demo-note">Tombol di atas membuka WhatsApp ke nomor ${escapeHtml(booking.waDisplay ?? booking.demoNumber ?? '')} dengan pesan yang sudah terisi. Bayar di tempat — tunai atau QRIS.</p>` : `<p class="demo-note">Form demo — tidak ada data yang dikirim atau disimpan.</p>`}`;
    // Round 3: the live summary lives OUTSIDE the <form>, in a sticky
    // dark aside in the right column — the original's layout (form left,
    // summary aside right, sticky top:86px). Inside the form, qa-site
    // reads the always-visible summary as a confirmation on every
    // submit (empty, name-only, closed-day). The aside also holds the
    // mini-hours + the rules list (when no summaryNote).
    const asideHtml = `
        <aside class="order-aside" aria-label="Ringkasan booking">
          <div class="summary summary-dark${ctx.rv()}" id="summary" aria-label="Ringkasan booking">
            <h3>Ringkasan booking</h3>
            <div class="sum-row"><span>Layanan</span><strong id="sum-service">—</strong></div>
            <div class="sum-row"><span>Barber</span><strong id="sum-barber">—</strong></div>
            <div class="sum-row"><span>Tanggal</span><strong id="sum-date">—</strong></div>
            <div class="sum-row"><span>Jam</span><strong id="sum-time">—</strong></div>
            <div class="sum-row"><span>Durasi</span><strong id="sum-duration">—</strong></div>
            <div class="sum-total"><span>Total bayar di tempat</span><strong id="sum-total">Rp0</strong></div>
            <div class="meter-wrap">
              <p class="meter-label" id="meter-label">0 dari 5 data terisi</p>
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
        <form class="booking${ctx.rv()}" id="bookingForm" novalidate>${formInner}
        </form>${asideHtml}
      </div>
    </div>
  </section>`;
  }

  // ---- legacy form (Roda Pagi): service select + live price + name + date.
  const options = flat.map((it) => {
    const priceNum = Number(String(it.price ?? '').replace(/[^0-9]/g, '')) || 0;
    return `              <option value="${escapeAttr(it.name)}" data-price="${priceNum}">${escapeHtml(it.name)} — ${escapeHtml(it.price)}${it.priceSuffix ? ` (${escapeHtml(it.priceSuffix)})` : ''}</option>`;
  }).join('\n');
  return `  <!-- BOOKING -->
  <section class="order" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <div class="order-grid">
        <div class="rules">
          <ul>
${rules || `            <li>${TODO('booking rules')}</li>`}
          </ul>
          <div class="mini-hours" aria-label="Jam buka singkat">
${miniHours || `            <div class="row"><span>TODO: jam buka singkat</span></div>`}
          </div>
        </div>
        <form class="booking${ctx.rv()}" id="bookingForm" novalidate>
          <div class="error-panel" id="errorPanel" tabindex="-1" hidden>
            <h3>Belum lengkap</h3>
            <ul id="errorList"></ul>
          </div>
          <div class="confirm-panel" id="konfirmasi" tabindex="-1" hidden>
            <h3>Booking tercatat (demo)</h3>
            <p id="confirmText"></p>
            <p class="demo-note">Ini demo — tidak ada data yang dikirim atau disimpan di mana pun.</p>
          </div>
          <div class="field">
            <label for="layananSelect">Layanan</label>
            <select id="layananSelect" name="layanan">
              <option value="" data-price="0">— Pilih layanan —</option>
${options}
            </select>
          </div>
          <div class="price-live" aria-live="polite">
            <span class="label">Harga jasa</span>
            <span class="value" id="hargaLive">Rp0</span>
          </div>
          <div class="field">
            <label for="nama">Nama pemesan</label>
            <input id="nama" name="nama" type="text" autocomplete="name" placeholder="Nama Anda">
          </div>
          <div class="field">
            <label for="tanggal">Tanggal drop-off</label>
            <input id="tanggal" name="tanggal" type="date">
            <p class="hint">${escapeHtml(form.dateHint ?? 'Pilih hari buka. Pesan sebelum 10.00 untuk hari yang sama.')}</p>
          </div>
          <button class="submit" type="submit">${escapeHtml(submitLabel)}</button>
          <p class="demo-note">Form demo — tidak ada data yang dikirim atau disimpan.</p>
        </form>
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
    items.push(`${escapeHtml(rec.displayName ?? r.resource)} (${escapeHtml(rec.license ?? 'license unknown')}) — ${escapeHtml(r?.use ?? '')}`);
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
        <h3>${escapeHtml(col.title)}</h3>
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

function renderGeneric(ctx, section) {
  ctx.placeholders.push(`section "${section.name}" uses layoutPattern "${section.layoutPattern}" — no dedicated renderer yet, generic shell emitted`);
  return `  <section class="${sectionId(section)}" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-title">
    <div class="wrap">
${sectionHead(ctx, section)}
      <p>${escapeHtml(section.visualIdea ?? '')}</p>
      ${TODO(`content for "${section.name}"`)}
    </div>
  </section>`;
}

// ------------------------------------------------- Fase 9B learnings ---
// Learnings extracted from Pangkas Senja + Arunika (see
// workspace/ades-phase9/fidelity/LEARNINGS_REPORT.md). Every check below
// is a WARNING, never an error: the existing Arunika contract still
// violates L1/L3/L4 and Roda still violates L5, and those builds must
// keep succeeding until their contracts are fixed. The checks exist so a
// NEW build cannot repeat the flaw silently.

const ID_DAYS = { senin: 'Mo', selasa: 'Tu', rabu: 'We', kamis: 'Th', jumat: 'Fr', sabtu: 'Sa', minggu: 'Su' };

/** Rendered kind of a section: card-grid splits by what it renders. */
function sectionKind(section, content) {
  if (section.layoutPattern !== 'card-grid') return section.layoutPattern;
  const name = String(section.name ?? '').toLowerCase();
  if (content.kenapa && /kenapa|pilih|mengapa|why/.test(name)) return 'card-grid:rule';
  if (content.barbers && /barber|team|staf|staff/.test(name)) return 'card-grid:barber';
  return 'card-grid:service';
}

// L1 — "nothing after the close" (Arunika flaw: its 2.932 px / 1.298-word
// reference wall sits AFTER the closing CTA band, so the visitor's last
// impression is a tech list, not the booking ask).
function checkSectionOrder(sections, warnings) {
  const ctaIdx = sections.map((s) => s.layoutPattern).lastIndexOf('cta-band');
  if (ctaIdx < 0) return;
  const after = sections.slice(ctaIdx + 1)
    .filter((s) => !(s.layoutPattern === 'single-column' && /footer/i.test(s.name ?? '')))
    .map((s) => s.name);
  if (after.length > 0) {
    warnings.push(`sections after the closing CTA band: ${after.join(', ')} — a cta-band is the last content section; move provenance/reference material before it or into the footer`);
  }
}

// L8 — no two sections share a rendered (layoutPattern, kind). The repo
// validator already forbids ADJACENT duplicate layoutPatterns and
// requires distinct visualIdea text; this catches non-adjacent repeats
// of the same rendered kind (e.g. two service card-grids three sections
// apart).
function checkSectionKinds(sections, content, warnings) {
  const seen = new Map();
  for (const s of sections) {
    // Fase 9C amendment to the Fase 9B spec: the footer is chrome, not
    // content — same exclusion as L1 (checkSectionOrder). Without this,
    // ANY contract with a 3D single-column section + footer warns on a
    // duplicate "single-column" kind, which is a false positive, not a
    // design flaw. Real content duplicates still warn.
    if (s.layoutPattern === 'single-column' && /footer/i.test(s.name ?? '')) continue;
    const kind = sectionKind(s, content);
    if (seen.has(kind)) {
      warnings.push(`sections "${seen.get(kind)}" and "${s.name}" share the rendered kind "${kind}" — vary the composition when the visitor's task changes (no-two-sections-share-layout)`);
    } else seen.set(kind, s.name);
  }
}

// L3 — the highlighted H1 line must differ from every other H1 line
// that exists (Arunika flaw: highlightColor #F3EFE6 IS the plain line
// colour, ratio 1.00 — the "highlight" is invisible). Skipped for
// monument-wordmark heroes, whose H1 is visually hidden.
function checkH1Highlight(contract, warnings) {
  const hero = contract.hero ?? {};
  const lines = Array.isArray(hero.h1Lines) ? hero.h1Lines : [];
  if (lines.length < 2) return;
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  if (patterns.includes('monument-wordmark-hero')) return;
  const theme = themeFor(contract);
  const hl = hero.highlightColor ?? theme.signal;
  const hlIdx = hero.highlightedLine ?? 0;
  const actIdx = h1ActionLineIndex(hero);
  const others = [];
  if (lines.some((_, i) => i !== hlIdx && i !== actIdx)) others.push(['plain', theme.onDark]);
  if (actIdx >= 0) others.push(['action', theme.signalOnDark]);
  for (const [label, color] of others) {
    const r = contrastRatio(hl, color);
    if (r !== null && r < 1.25) {
      warnings.push(`hero.highlightColor ${hl} is indistinguishable from the ${label} H1 line colour ${color} (contrast ${r.toFixed(2)}:1 < 1.25) — the highlighted line will not read as highlighted`);
    }
  }
}

// L4 — a site that sells a named-person service must show the person
// (Arunika flaw: content.barbers names Andi/Bimo/Reza, but no section
// renders them; the names only surface inside form radio labels).
function checkNamedPeople(contract, content, warnings) {
  if (!Array.isArray(content.barbers) || content.barbers.length === 0) return;
  const shown = (contract.sections ?? []).some((s) => sectionKind(s, content) === 'card-grid:barber');
  if (!shown) {
    warnings.push(`content.barbers names ${content.barbers.length} people but no section shows them — the visitor cannot choose a person before the form`);
  }
}

// L7 — monument wordmark fill contrast (Senja flaw, measured by axe at
// 1.55:1 on the regen; the fill is the highlight colour at 22% over the
// dark brand field). Warning only: the wordmark is decorative
// (aria-hidden) and the text H1 stays in the DOM for assistive tech.
function checkWordmarkContrast(contract, warnings) {
  const patterns = (contract.patterns ?? []).map((p) => p.pattern ?? p);
  if (!patterns.includes('monument-wordmark-hero')) return;
  const theme = themeFor(contract);
  const hl = parseHex(contract.hero?.highlightColor ?? theme.signal);
  const bg = parseHex(theme.dark);
  if (!hl || !bg) return;
  const comp = '#' + ['r', 'g', 'b'].map((c) => Math.round(0.22 * hl[c] + 0.78 * bg[c]).toString(16).padStart(2, '0')).join('');
  const r = contrastRatio(comp, theme.dark);
  if (r !== null && r < 3) {
    warnings.push(`monument wordmark fill ${comp} (highlight at 22% over ${theme.dark}) is ${r.toFixed(2)}:1 — decorative only (aria-hidden); keep the text H1 in the DOM and do not rely on the wordmark for legibility`);
  }
}

// M1 — proof must appear fast: a proof element (proof strip section,
// reference-grid/logo wall, or gallery) within the first 2 content
// sections after the hero. Sources: Linear, Stripe, Figma, Superhuman,
// Niagahoster — proof lands directly below the hero, before any feature.
function checkProofFast(sections, warnings) {
  const PROOF = new Set(['reference-grid', 'gallery']);
  const idx = sections.findIndex((s, i) => i > 0 && (PROOF.has(s.layoutPattern) || /bukti|proof|dibangun dengan/i.test(s.name ?? '')));
  if (idx < 0 || idx > 2) {
    warnings.push(`no proof element within the first 2 sections after the hero — evidence waits too long; move a proof strip, reference wall, or gallery up (proof-strip-below-hero)`);
  }
}

// M2 — every "why/feature" card-grid section must attach a checkable
// number or proof to each card. Sources: Webflow, Vercel, Shopify,
// Calendly, Attio — each feature block is followed by a numbered case.
// A card counts as proven when its body or stat contains a digit AND
// the stat is non-empty. Cards are read from content.kenapa (cards) or
// the section's own items where available; sections without card data
// are skipped, never assumed.
function checkProofAttached(contract, content, warnings) {
  const cards = Array.isArray(content.kenapa) ? content.kenapa : [];
  if (cards.length === 0) return;
  const unproven = cards.filter((c) => !(/\d/.test(String(c.stat ?? '')) || /\d/.test(String(c.body ?? '')))).map((c) => c.title ?? '(tanpa judul)');
  if (unproven.length > 0) {
    warnings.push(`cards without an attached checkable number: ${unproven.join(', ')} — attach an auditable stat to each claim (proof-attached-to-claim)`);
  }
}

// M3 — testimonials without full attribution must not be used, and a
// page with zero named testimonials must say so in the build record.
// Sources: Linear, Stripe, Basecamp, Webflow, Calendly — every quote
// carries name + role + org + measurable outcome; no anonymous quote
// appears on any of the 17 reference sites.
function checkTestimonialAttribution(contract, content, warnings) {
  const t = Array.isArray(content.testimonials) ? content.testimonials : [];
  const bad = t.filter((x) => !(x.name && x.role && x.org && x.outcome)).map((x) => x.name ?? '(tanpa nama)');
  if (bad.length > 0) {
    warnings.push(`testimonials without full attribution (name + role + org + outcome): ${bad.join(', ')} — drop them; an unattributed quote damages trust (named-testimonial-only)`);
  }
  if (t.length === 0) {
    warnings.push(`no named testimonials on this page — trust rests on internal proof only (QA numbers, live screenshots, stack wall); do not invent testimonials to fill the slot`);
  }
  // Fase 13: fictional examples are allowed ONLY when flagged and labelled
  // on the page (the compiler renders the "Contoh" badge). Record the fact
  // in the build record so an example is never mistaken for a real client.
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

// M4 — the page must state an explicit, operational risk reversal in
// copy (not a slogan). Sources: Kit (free migration, "~1 hour of your
// time"), Niagahoster (30-day guarantee in hero), Mailchimp ("cancel or
// downgrade at any time" x2). ADES instance: free 24h consultation +
// contract-before-build + 2 revisions included.
function checkRiskReversal(contract, content, warnings) {
  const rr = String(content.riskReversal ?? '');
  const hay = [rr, ...((contract.sections ?? []).map((s) => `${s.name ?? ''} ${s.sub ?? ''} ${s.purpose ?? ''}`)), String(content.ctaBand?.tagline ?? '')].join(' ');
  const has = /gratis|kontrak disetujui dulu|revisi termasuk|tanpa kartu|garansi|batal kapan|uang kembali|migrasi gratis/i.test(hay);
  if (!rr || !has) {
    warnings.push(`no explicit operational risk reversal in copy — state one concretely (free consultation, contract-before-build, revisions included, money-back, cancel anytime) instead of a slogan (contract-first-risk-reversal)`);
  }
}

// M5 — big numeric claims must carry attribution. Sources: Stripe,
// Figma ("Based on data from March 2025"), Framer, Shopify ("Based on
// external study ... April, 2023"). A claim counts as attributed when
// its text appears in content.proofNumbers with a non-empty source.
function checkAuditableNumbers(contract, content, warnings) {
  const nums = Array.isArray(content.proofNumbers) ? content.proofNumbers : [];
  const attributed = new Set(nums.filter((n) => n.text && n.source).map((n) => String(n.text)));
  const hay = [...(contract.hero?.heroFacts ?? []), ...((content.kenapa ?? []).map((c) => String(c.stat ?? '')))];
  const BIG = /(\d{2,}%|\d[\d.,]*\s*(juta|ribu|M\b|B\b|T\b)|Rp[\d.]{4,}|\d+(\.\d+)?\s*(ms|dtk|detik)\b)/;
  const unattributed = hay.filter((s) => BIG.test(String(s)) && ![...attributed].some((a) => String(s).includes(a)));
  if (unattributed.length > 0) {
    warnings.push(`numeric claims without attribution: ${unattributed.map((s) => `"${String(s).replace(/<[^>]+>/g, '').slice(0, 60)}"`).join(', ')} — add each to content.proofNumbers with its source (auditable-numbers)`);
  }
}

// M6 — hero must carry a primary (transaction) CTA and a secondary
// (educational) CTA. Sources: Vercel ("Deploy now" + "Talk to sales"),
// Duolingo ("Get Started" repeated), Attio (mid-page "Start for free").
function checkDualHeroCTA(contract, warnings) {
  const h = contract.hero ?? {};
  if (!h.primaryCTA?.destination) warnings.push(`hero has no primary CTA — every hero needs one transaction CTA (dual-hero-cta)`);
  if (!h.secondaryCTA?.destination) warnings.push(`hero has no secondary CTA — give hesitant visitors an educational exit (dual-hero-cta)`);
}

// M7 — the closing cta-band must echo the process steps, not just a
// button. Sources: Shopify (3 numbered steps), Calendly (marquee of 4
// outcomes), Duolingo (4 operational steps).
function checkProcessClosing(contract, content, warnings) {
  const steps = (content.steps?.items ?? []).map((s) => String(s.title ?? ''));
  if (steps.length === 0) return;
  const tag = String(content.ctaBand?.tagline ?? '');
  const echoed = steps.filter((t) => tag.toLowerCase().includes(t.toLowerCase().split(' ')[0]));
  if (echoed.length === 0) {
    warnings.push(`closing CTA band does not echo any process step (${steps.join(' → ')}) — restate the steps in the tagline so visitors leave with a concrete "start" (process-closing)`);
  }
}

// M8 — at least one non-FAQ section must answer an objection in its
// own copy (not only the FAQ). Sources: Stripe, Framer, Notion,
// Superhuman. FAQ-long closers (Kit, Duolingo, Niagahoster) handle
// operational objections; the big objections (price, complexity, trust)
// belong in copy.
function checkObjectionInCopy(contract, content, warnings) {
  const OBJECTION = /mahal|harga tetap|ribet|tanpa kejutan|bukti dulu|kontrak dulu|tanpa kartu|gratis|revisi|terpercaya|bisa dicek|tanpa.*biaya/i;
  const outsideFaq = (contract.sections ?? []).filter((s) => s.layoutPattern !== 'faq')
    .some((s) => OBJECTION.test(`${s.name ?? ''} ${s.sub ?? ''} ${s.purpose ?? ''} ${s.visualIdea ?? ''}`));
  if (!outsideFaq) {
    warnings.push(`no section outside the FAQ answers an objection in its own copy — answer the big objections (price, complexity, trust) where the claim is made (objection-in-copy)`);
  }
}

// L2 — hero element budget at build time (Arunika flaw, rendered: 16
// perceived elements > maxElements 15). Static mirror of the
// qa-commercial v2.4 "perceived element" definition: an element with
// direct text and no text-bearing ancestor, plus media/controls/SVG.
// Calibration: subtrees under .visually-hidden do NOT count — that is
// what reproduces the Fase 6B rendered counts (Arunika 16, Senja 14,
// Roda 15, Pilot 1 v2 13). The rendered QA count remains the arbiter.
// The scanner assumes the compiler's own escaped output (no raw ">" in
// attribute values).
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

function checkHeroBudget(heroHtml, contract, warnings) {
  const max = contract.hero?.maxElements;
  if (typeof max !== 'number') return;
  const n = perceivedHeroCount(heroHtml);
  if (n > max) {
    warnings.push(`hero renders ${n} perceived elements, over hero.maxElements=${max} — one loud element only; move the rest below the hero or into the proof strip`);
  }
}

// L9 — LocalBusiness JSON-LD (neither original has structured data).
// Built only from content-pack facts: business name/address/city,
// opening hours from hours.rows (parseable rows only — an unparseable
// row is omitted, never invented), price range from services.flat.
function jsonLdFor(content) {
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
    '@type': 'LocalBusiness',
    name: biz.name,
    ...(content.metaDescription ? { description: content.metaDescription } : {}),
    ...(biz.address || biz.city ? { address: [biz.address, biz.city].filter(Boolean).join(', ') } : {}),
    ...(hours.length > 0 ? { openingHours: hours } : {}),
    ...(prices.length > 0 ? { priceRange: Math.min(...prices) === Math.max(...prices) ? `Rp${Math.min(...prices)}` : `Rp${Math.min(...prices)} - Rp${Math.max(...prices)}` } : {}),
  };
  return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n</script>`;
}

// ------------------------------------------------------------- main entry ---

export function compileContract(contract, content = {}, options = {}) {
  const warnings = [];
  const placeholders = [];
  const motion = contract.motion ?? {};
  // Fase 12: an unknown scaffold never silently renders as monument.
  const scaffold = scaffoldFor(contract);
  if (contract.scaffold !== undefined && contract.scaffold !== scaffold) {
    warnings.push(`unknown scaffold "${contract.scaffold}" — rendering as "monument"; declare monument | proof-first | narrative`);
  }
  const revealBudget = { remaining: motion.revealCount ?? 0, used: 0 };
  const sections = contract.sections ?? [];
  // Fase 9B learnings — build-time warnings (never errors; see the
  // helpers above for the evidence behind each one). Simulation of
  // these checks over the 4 example contracts is in
  // workspace/ades-phase9/fidelity/analysis/simulate_checks.py.
  checkSectionOrder(sections, warnings);
  checkSectionKinds(sections, content, warnings);
  checkH1Highlight(contract, warnings);
  checkNamedPeople(contract, content, warnings);
  checkWordmarkContrast(contract, warnings);
  // Fase 11 learnings — build-time warnings (never errors; see the
  // helpers above for the evidence behind each one). Spec in
  // workspace/ades-phase11/COMPILER_CHECKS_M1-M8.md.
  checkProofFast(sections, warnings);
  checkProofAttached(contract, content, warnings);
  checkTestimonialAttribution(contract, content, warnings);
  checkRiskReversal(contract, content, warnings);
  checkAuditableNumbers(contract, content, warnings);
  checkDualHeroCTA(contract, warnings);
  checkProcessClosing(contract, content, warnings);
  checkObjectionInCopy(contract, content, warnings);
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
    onDark: false,
    rv() {
      if (revealBudget.remaining > 0) { revealBudget.remaining -= 1; revealBudget.used += 1; return ' reveal'; }
      return '';
    },
    rvAttr() {
      if (revealBudget.remaining > 0) { revealBudget.remaining -= 1; revealBudget.used += 1; return ' class="reveal"'; }
      return '';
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
  const strip = content.strip ?? `ADES v${contract.schemaVersion} — Demo, bukan situs nyata`;
  const brandWords = (business.shortName ?? business.name ?? 'ADES').split(/\s+/);
  const brandHtml = brandWords.length > 1
    ? `${escapeHtml(brandWords.slice(0, -1).join(' '))} <b>${escapeHtml(brandWords[brandWords.length - 1])}</b>`
    : escapeHtml(brandWords[0]);
  const nav = (content.nav ?? []).map((n) => `      <a href="${escapeAttr(n.href)}">${escapeHtml(n.label)}</a>`).join('\n');

  const bodySections = [];
  const wordCounts = {};
  let footerHtml = '';
  let prevLayout = '';
  for (const section of sections) {
    ctx.onDark = ['steps', 'timetable'].includes(section.layoutPattern);
    // Fase 13: the section directly after the hero is the static-proof
    // handoff (qa-commercial check 11 looks for [data-static-handoff]
    // there when handoff.kind is static-proof).
    ctx.afterHero = prevLayout === 'hero';
    let html = '';
    if (section.layoutPattern === 'hero') html = renderHero(ctx);
    else if (section.layoutPattern === 'price-board') html = renderPriceBoard(ctx, section);
    else if (section.layoutPattern === 'card-grid') html = renderCardGrid(ctx, section);
    else if (section.layoutPattern === 'proof-strip') html = renderCardGrid(ctx, section);
    else if (section.layoutPattern === 'steps') html = renderSteps(ctx, section);
    else if (section.layoutPattern === 'process') html = renderProcess(ctx, section);
    else if (section.layoutPattern === 'gallery') html = renderGallery(ctx, section);
    else if (section.layoutPattern === 'faq') html = renderFaq(ctx, section);
    else if (section.layoutPattern === 'testimonials') html = renderTestimonials(ctx, section);
    else if (section.layoutPattern === 'case-study') html = renderCaseStudies(ctx, section);
    else if (section.layoutPattern === 'timetable') html = renderTimetable(ctx, section);
    else if (section.layoutPattern === 'cta-band') html = renderCtaBand(ctx, section);
    else if (section.layoutPattern === 'reference-grid') html = renderReferenceGrid(ctx, section);
    else if (section.layoutPattern === 'form') html = renderForm(ctx, section);
    else if (section.layoutPattern === 'single-column' && /3D/i.test(section.name) && (contract.patterns ?? []).some((p) => (p?.pattern ?? p) === 'threejs-signature-scene')) html = renderWebglSection(ctx, section);
    else if (section.layoutPattern === 'single-column' && /footer/i.test(section.name)) footerHtml = renderFooter(ctx, section);
    else html = renderGeneric(ctx, section);
    // Fase 9B (L2): hero element budget, checked at build time from the
    // emitted hero HTML (static mirror of the qa-commercial perceived
    // count; the rendered count remains the arbiter).
    if (section.layoutPattern === 'hero' && html) checkHeroBudget(html, contract, warnings);
    if (html) {
      bodySections.push(html);
      // Word count counts VISIBLE text only: hidden error/confirm panels are
      // excluded, matching qa-commercial check 3 (visible words per section).
      const visible = html
        .replace(/<div class="(?:error|confirm)-panel"[^>]*hidden[^>]*>[\s\S]*?<\/div>/g, ' ')
        .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      wordCounts[section.name] = wordCount(visible);
      const max = contract.text?.maxWordsPerSection;
      if (typeof max === 'number' && wordCounts[section.name] > max) {
        warnings.push(`section "${section.name}" has ${wordCounts[section.name]} visible words, over text.maxWordsPerSection=${max}`);
      }
      // Marquee handoff band, directly under the hero (not a section, so
      // it is not word-counted with any section).
      if (section.layoutPattern === 'hero' && contract.hero?.handoff?.kind === 'marquee') {
        const marqueeHtml = renderMarquee(ctx);
        if (marqueeHtml) bodySections.push(marqueeHtml);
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

  // Signal budget: the structural placements the renderer actually emits.
  // The list is computed, not hardcoded: no submit without a form section,
  // no closed-day marker without a closed row, no H1 accent line when the
  // highlighted line IS the last line.
  const signalEmitted = ['header a.cta', 'hero a.cta'];
  if (formSection) signalEmitted.push('button.submit');
  signalEmitted.push('span.status');
  if ((content.hours?.rows ?? []).some((r) => r.closed)) signalEmitted.push('.timetable .closed .day');
  if (h1ActionLineIndex(contract.hero ?? {}) >= 0) signalEmitted.push('h1 .line.hl');
  const signalMax = contract.colorRoles?.signalMaxElements ?? 6;
  if (signalEmitted.length > signalMax) {
    warnings.push(`signal elements emitted (${signalEmitted.length}) exceed colorRoles.signalMaxElements=${signalMax}`);
  }

  const html = `<!DOCTYPE html>
<html lang="${escapeAttr(content.lang ?? 'id')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeAttr(metaDescription)}">
${jsonLdFor(content)}
${externalDepsHead(contract)}
${cssVendorLinks(requiredResult)}
<style>
${cssFor(contract)}
</style>
</head>
<body class="scaffold-${scaffold}">
<a href="#utama" style="position:absolute;left:-9999px;top:0;background:var(--c-dark);color:var(--c-on-dark);font-weight:800;padding:12px 16px;z-index:100" onfocus="this.style.left='8px'" onblur="this.style.left='-9999px'">Lewati ke konten utama</a>
<header class="site">
  <div class="strip">${escapeHtml(strip)}</div>
  <div class="wrap">
    <a class="brand" href="#utama">${brandHtml}</a>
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
</body>
</html>
`;

  // Fase 9B (L5 + L6) — verification on the emitted page. Scripts are
  // stripped first: bookingScript carries the wa.me URL template
  // unconditionally (compile.mjs:834), so a wa.me inside <script> is not
  // a contact path the visitor can use.
  {
    const pageText = html.replace(/<script[\s\S]*?<\/script>/gi, ' ');
    if (formSection && !/(wa\.me|tel:|mailto:|google\.com\/maps)/.test(pageText)) {
      warnings.push('no digital contact path outside the booking form (wa.me / tel: / mailto: / maps) — a visitor who will not fill the form cannot reach the business');
    }
    const heroMatch = /<section class="hero"[\s\S]*?<\/section>/.exec(pageText);
    if (heroMatch) {
      const rest = pageText.replace(heroMatch[0], ' ');
      // Fase 9C amendment to the Fase 9B spec: data:-URI images are
      // inline — there is no fetch to defer — and a display:none lazy
      // image never loads at all, which broke the WebGL fallback's
      // images check (registry-proof loads it eagerly: 43/43). Only
      // network images are counted here.
      const lazyMissing = (rest.match(/<img\b[^>]*>/gi) ?? []).filter((t) => !/loading\s*=\s*["']lazy["']/.test(t) && !/src\s*=\s*["']data:/.test(t)).length;
      if (lazyMissing > 0) {
        warnings.push(`${lazyMissing} below-fold <img> without loading="lazy" — below-fold images must lazy-load`);
      }
    }
  }

  return {
    html,
    report: {
      scaffold,
      warnings,
      placeholders,
      revealUsed: revealBudget.used,
      revealDeclared: motion.revealCount ?? 0,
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
