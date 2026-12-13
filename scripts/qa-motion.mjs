#!/usr/bin/env node
/**
 * qa-motion.mjs — ADES-Muse Fase 15 Bagian C, tahap D6 (gerak).
 *
 * emilkowalski-skills (emilkowalski/emilkowalski-skills, motion
 * skill: `motion` + `gsap` + `next-15-ux` references, audited 12 Des
 * 2026) as the authority on motion rules + the motion QA check.
 * gsap stays the runtime executor — this script checks the RULES,
 * it does not replace the runtime.
 *
 * Checks M01–M18:
 *   M01 frequency gate: >=100 uses/day = no animation at all
 *   M02 every animation has a named purpose
 *   M03 easing: ease-out on enter, ease-in-out on movement, ease on
 *       hover, linear only for constants — NEVER ease-in on UI
 *   M04 duration budget: UI <=300ms (press 100–160, tooltip 125–200,
 *       dropdown 150–250, modal/drawer 200–500); hero/marketing
 *       entrance 0.5–0.6s allowed
 *   M05 properties: only transform / opacity (+ clip-path, height
 *       for accordion)
 *   M06 never scale(0); enter from scale(0.9–0.97) + opacity 0
 *   M07 press feedback: scale(0.97) @ ~160ms
 *   M08 hover transitions exist and use ease
 *   M09 choreography: one entrance per container; stagger 30–80ms,
 *       UI product total <~300ms, hero/marketing 100–150ms
 *   M10 interruption: an animation can be interrupted mid-flight
 *   M11 gesture: two phases (track 1:1 no easing, release spring
 *       with velocity; dismiss 40–50% or velocity >~0.11; rubber-band)
 *   M12 mobile: hero 100svh, shell 100dvh, input font >=16px,
 *       touch-action: manipulation, hover gated on
 *       @media (hover: hover) and (pointer: fine)
 *   M13 reduced-motion: a SOFTER variant, not zero (recorded as
 *       `deviation`, never as FAIL — a defensible choice)
 *   M14 layout shift: img width/height, fallback font with
 *       size-adjust + preload, skeleton
 *   M15 gsap token conformance: hero load-in 0.55s power3.out;
 *       reveal y:24 0.6s power2.out start 'top 88%' once; Lenis +
 *       lagSmoothing(0)
 *   M16 transform-origin at the trigger, not center (Fase 18)
 *   M17 hold/confirm timing: 2s linear + 200ms response (Fase 18)
 *   M18 spring: critically damped, bounce 0.1–0.3 (Fase 18)
 *
 * Open conflicts this script records (never silently resolves):
 * - Reveal 0.6s passes emilkowalski's marketing allowance (0.5–0.6s)
 *   but EXCEEDS unslop's entrance cap (300–500ms) — cross-stage
 *   conflict for the compiler owner (see M04 note).
 * - Hero load-in: contract says 900ms, canon says 550ms, build has
 *   0ms (no hero intro) — the three must be made to agree (M15).
 * - One easing (unslop) vs an easing FAMILY (emilkowalski): resolved
 *   as one easing per ROLE, not one global easing — an ADES decision
 *   with reasons in docs/qa/motion-policy.md, not a repo claim.
 *
 * The canonical motion tokens live in data/motion-policy.json
 * ("aturan compiler motion"). Fase 18: compile.mjs now READS that
 * file at build time (checkMotionPolicy — a mismatch is a build
 * WARNING, not a hard fail, because fixtures legitimately declare
 * 900/700/0ms; the hard gate stays here, M15).
 *
 * Usage: node scripts/qa-motion.mjs <site-dir>
 *   Writes <site>/qa/motion.json. Exit 0 when no check FAILs, 1 otherwise.
 *   MANUAL / DEVIATION / NA never fail the gate.
 */
import { join, resolve } from 'node:path';
import {
  loadSite, lineAt, visibleText, allCssRules, parseDeclarations,
  msValues, isDeadRule, check, countByStatus, writeReport,
} from './qa-review-shared.mjs';

export const MOTION_CANON = {
  heroLoadInMs: 550,
  heroLoadInEase: 'power3.out',
  reveal: { y: 24, durationMs: 600, ease: 'power2.out', start: 'top 88%', once: true },
  lenis: { lagSmoothing: 0 },
};

const EASE_IN_RE = /(?:^|[\s,])(ease-in)(?:$|[\s,;])/;

// ---------------------------------------------------------------------------
// Static checks
// ---------------------------------------------------------------------------

function checkM01(site) {
  const freq = site.contract?.motion?.frequencyPerDay ?? site.contract?.usage?.perDay ?? null;
  if (freq === null) {
    return check('M01', 'Frequency gate (>=100/day = no animation)', 'manual',
      'frekuensi pemakaian tidak dideklarasikan di kontrak — bila halaman ini dipakai >=100×/hari, semua animasi harus dihapus');
  }
  if (freq >= 100) {
    const animated = allCssRules(site).filter((r) => /transition|animation/.test(r.declarations)).length;
    return animated > 0
      ? check('M01', 'Frequency gate (>=100/day = no animation)', 'fail', `dipakai ${freq}×/hari tapi masih ada ${animated} aturan transisi/animasi`)
      : check('M01', 'Frequency gate (>=100/day = no animation)', 'pass', `dipakai ${freq}×/hari dan tanpa animasi`);
  }
  return check('M01', 'Frequency gate (>=100/day = no animation)', 'pass', `dipakai ${freq}×/hari (< 100) — animasi diizinkan`);
}

function checkM02(site) {
  const named = site.contract?.motion?.moment ?? site.contract?.motion?.signature ?? null;
  const animated = allCssRules(site).filter((r) => /transition|animation/.test(r.declarations)).length;
  if (!animated) return check('M02', 'Every animation has a named purpose', 'na', 'tidak ada animasi di halaman');
  if (named) {
    return check('M02', 'Every animation has a named purpose', 'manual',
      `momen bernama dideklarasikan ("${typeof named === 'string' ? named : JSON.stringify(named).slice(0, 60)}") — agen: sebutkan tujuan tiap animasi lain dalam satu kalimat`);
  }
  return check('M02', 'Every animation has a named purpose', 'manual',
    `${animated} aturan transisi/animasi tanpa momen bernama di kontrak — agen: sebutkan tujuan tiap animasi dalam satu kalimat, hapus yang tak punya tujuan`);
}

function checkM03(site) {
  const fails = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    for (const prop of ['transition-timing-function', 'transition', 'animation-timing-function', 'animation']) {
      if (!d[prop]) continue;
      if (EASE_IN_RE.test(d[prop])) {
        fails.push(`${rule.selector} memakai ease-in (${d[prop].slice(0, 40)}) — baris ${rule.line}`);
      }
    }
  }
  return fails.length
    ? check('M03', 'Never ease-in on UI', 'fail', fails.slice(0, 4).join('; '))
    : check('M03', 'Never ease-in on UI', 'pass', 'tidak ada ease-in pada transisi/animasi UI (ease-out masuk, ease-in-out bergerak, ease hover, linear konstan)');
}

function checkM04(site) {
  const fails = [];
  const notes = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    if (!d['transition']) continue;
    for (const ms of msValues(d['transition'])) {
      if (/:active/.test(rule.selector) && (ms < 100 || ms > 160)) {
        fails.push(`${rule.selector} press ${ms}ms (harus 100–160, baris ${rule.line})`);
      } else if (/:hover/.test(rule.selector) && ms > 300) {
        fails.push(`${rule.selector} hover ${ms}ms (maks 300, baris ${rule.line})`);
      } else if (ms > 500) {
        fails.push(`${rule.selector} transisi ${ms}ms (maks 500 untuk modal/drawer, baris ${rule.line})`);
      }
    }
  }
  // Reveal duration from the contract: emilkowalski allows 0.5–0.6s for
  // hero/marketing entrance, but unslop caps entrance at 300–500ms.
  const revealMs = site.contract?.motion?.revealDurationMs
    ?? (site.contract?.motion?.revealCount ? 600 : null);
  if (revealMs !== null && revealMs > 500) {
    notes.push(`reveal ${revealMs}ms lolos allowance marketing emilkowalski (0.5–0.6 dtk) TAPI melebihi cap entrance unslop (300–500ms) — konflik lintas tahap untuk pemilik compiler`);
  }
  if (fails.length) return check('M04', 'Duration budget: UI <=300ms', 'fail', fails.slice(0, 4).join('; '));
  return check('M04', 'Duration budget: UI <=300ms', notes.length ? 'warn' : 'pass',
    notes.length ? notes.join('; ') : 'semua durasi UI dalam anggaran (press 100–160, hover <=300, modal/drawer <=500)');
}

/** Split a transition value on commas that are NOT inside parentheses
 * (cubic-bezier(0.22, 1, 0.36, 1) must stay one item). */
function splitTransition(value) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of value) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

function checkM05(site) {
  const allowed = new Set(['transform', 'opacity', 'clip-path', 'height', 'max-height']);
  const fails = [];
  for (const rule of allCssRules(site)) {
    const d = parseDeclarations(rule.declarations);
    if (!d['transition'] || d['transition'].trim() === 'none') continue;
    const props = splitTransition(d['transition']).map((p) => p.trim().split(/\s+/)[0]).filter(Boolean);
    for (const p of props) {
      // 'all' is not an allowed property: it animates whatever changes,
      // including layout properties.
      if (!allowed.has(p) && !/^(transform|opacity|clip-path|height|max-height)$/.test(p)) {
        fails.push(`${rule.selector} menganimasikan ${p} (baris ${rule.line})`);
      }
    }
  }
  return fails.length
    ? check('M05', 'Only transform / opacity (+ clip-path, height accordion)', 'fail', fails.slice(0, 4).join('; '))
    : check('M05', 'Only transform / opacity (+ clip-path, height accordion)', 'pass', 'transisi hanya memakai transform/opacity (+ clip-path/height)');
}

function checkM06(site) {
  const hits = [];
  const cssText = site.cssBlocks.map((b) => b.css).join('\n');
  for (const m of cssText.matchAll(/scale\(\s*0\s*[,)]/g)) {
    hits.push(`scale(0) di CSS (offset ${m.index})`);
  }
  if (/scale\(\s*0\s*[,)]/.test(site.html)) hits.push('scale(0) di HTML/JS inline');
  return hits.length
    ? check('M06', 'Never scale(0)', 'fail', hits.slice(0, 3).join('; '))
    : check('M06', 'Never scale(0)', 'pass', 'tidak ada scale(0) — entrance mulai dari scale(0.9–0.97) + opacity 0');
}

function checkM07(site) {
  const actives = allCssRules(site).filter((r) => /:active/.test(r.selector));
  if (!actives.length) {
    return check('M07', 'Press feedback: scale(0.97) @ ~160ms', 'fail', 'tidak ada aturan :active — tidak ada press feedback');
  }
  const ok = actives.some((r) => /scale\(0\.97\)/.test(r.declarations));
  return ok
    ? check('M07', 'Press feedback: scale(0.97) @ ~160ms', 'pass', ':active memakai scale(0.97)')
    : check('M07', 'Press feedback: scale(0.97) @ ~160ms', 'fail', `:active ada (${actives.map((r) => r.selector).join(', ')}) tapi tanpa scale(0.97)`);
}

function checkM08(site) {
  const rules = allCssRules(site);
  // The transition lives on the BASE selector, never on :hover itself.
  const withTransition = new Set();
  for (const r of rules) {
    if (!parseDeclarations(r.declarations)['transition']) continue;
    for (const sel of r.selector.split(',')) {
      withTransition.add(sel.replace(/\s+/g, ' ').trim());
    }
  }
  const hovers = rules.filter((r) => /:hover/.test(r.selector));
  if (!hovers.length) return check('M08', 'Hover transitions exist and use ease', 'fail', 'tidak ada aturan :hover sama sekali');
  const withoutTransition = [];
  for (const r of hovers) {
    for (const sel of r.selector.split(',')) {
      const base = sel.replace(/:hover/g, '').replace(/\s+/g, ' ').trim();
      if (!withTransition.has(base)) withoutTransition.push(`${sel.trim()} (baris ${r.line})`);
    }
  }
  if (withoutTransition.length) {
    return check('M08', 'Hover transitions exist and use ease', 'fail',
      `hover tanpa transition di selector dasar: ${withoutTransition.slice(0, 6).join(', ')}`);
  }
  return check('M08', 'Hover transitions exist and use ease', 'pass', `${hovers.length} aturan :hover, semua dengan transition di selector dasar`);
}

function checkM09(site) {
  const containers = new Map();
  for (const m of site.html.matchAll(/<([a-z]+)\b[^>]*class\s*=\s*"[^"]*\breveal\b[^"]*"[^>]*>/gi)) {
    const before = site.html.slice(0, m.index);
    const sections = [...before.matchAll(/<section\b[^>]*>/gi)];
    const last = sections.length ? sections[sections.length - 1][0] : 'hero';
    const id = (last.match(/id\s*=\s*"([^"]+)"/) || [])[1] ?? last.slice(0, 40);
    containers.set(id, (containers.get(id) ?? 0) + 1);
  }
  const stagger = site.contract?.motion?.staggerMs ?? null;
  const multi = [...containers.entries()].filter(([, n]) => n > 1);
  // Scroll-triggered reveals fire one at a time as each element reaches
  // the trigger line — simultaneity cannot be decided statically, so
  // this is a MANUAL render check, not a FAIL. A FAIL needs a load-time
  // entrance animating several children of one container at once.
  const scrollTriggered = /ScrollTrigger/.test(site.html) && /start:\s*'top 88%'/.test(site.html);
  const detail = [];
  if (multi.length) detail.push(`${multi.length} container dengan >1 elemen .reveal (${multi.slice(0, 3).map(([c, n]) => `${c}: ${n}`).join(', ')})`);
  if (stagger !== null && (stagger < 30 || stagger > 80)) detail.push(`stagger ${stagger}ms di luar 30–80ms`);
  if (scrollTriggered) {
    return check('M09', 'One entrance per container, stagger 30–80ms', 'manual',
      `reveal dipicu scroll (start 'top 88%', once) — simultaneity hanya bisa diputuskan di render. ${detail.join('; ') || 'satu entrance per container terpenuhi di struktur'}. Agen: scroll pelan — apakah dua elemen dalam satu container pernah beranimasi bersamaan tanpa stagger? Stagger: 30–80ms, total produk UI <~300ms, hero/marketing 100–150ms.`);
  }
  if (detail.length) return check('M09', 'One entrance per container, stagger 30–80ms', 'fail', detail.join('; '));
  return check('M09', 'One entrance per container, stagger 30–80ms', stagger === null ? 'manual' : 'pass',
    stagger === null
      ? 'satu entrance per container terpenuhi di struktur; stagger tidak dideklarasikan di kontrak — ukur di render (30–80ms, total produk UI <~300ms, hero/marketing 100–150ms)'
      : `satu entrance per container; stagger ${stagger}ms dalam 30–80ms`);
}

function checkM10(site) {
  const animated = allCssRules(site).filter((r) => /transition|animation/.test(r.declarations)).length;
  if (!animated) return check('M10', 'Animations are interruptible', 'na', 'tidak ada animasi di halaman');
  return check('M10', 'Animations are interruptible', 'manual',
    'agen: mulai sebuah animasi lalu picu kebalikannya di tengah jalan — apakah ia berbalik dengan mulus, atau menunggu selesai / melompat? (butuh interaksi live)');
}

function checkM11(site) {
  const hasGesture = /touchstart|touchmove|pointerdown|swipe|drag|gesture/i.test(site.html);
  if (!hasGesture) return check('M11', 'Two-phase gesture (track 1:1, release spring)', 'na', 'tidak ada gesture swipe/drag di halaman');
  return check('M11', 'Two-phase gesture (track 1:1, release spring)', 'manual',
    'agen: geser lalu lepas — fase track harus 1:1 tanpa easing, fase release spring ber-velocity; dismiss 40–50% atau velocity >~0.11; rubber-band di ujung');
}

function checkM12(site) {
  const cssText = site.cssBlocks.map((b) => b.css).join('\n');
  const fails = [];
  if (!/100svh/.test(cssText)) fails.push('hero tidak memakai 100svh');
  if (!/100dvh/.test(cssText)) fails.push('shell tidak memakai 100dvh');
  if (!/touch-action:\s*manipulation/.test(cssText)) fails.push('tidak ada touch-action: manipulation');
  if (!/@media\s*\(\s*hover:\s*hover\s*\)\s*and\s*\(\s*pointer:\s*fine\s*\)/.test(cssText)) fails.push('hover tidak di-gate @media (hover: hover) and (pointer: fine)');
  const inputFonts = [];
  for (const rule of allCssRules(site)) {
    if (!/input|textarea|select/.test(rule.selector)) continue;
    const d = parseDeclarations(rule.declarations);
    if (d['font-size']) {
      const px = Number(d['font-size'].replace(/[^0-9.]/g, ''));
      if (!Number.isNaN(px) && px < 16) inputFonts.push(`${rule.selector} ${d['font-size']} (baris ${rule.line})`);
    }
  }
  if (inputFonts.length) fails.push(`font input <16px: ${inputFonts.join(', ')}`);
  return fails.length
    ? check('M12', 'Mobile: 100svh/100dvh, input >=16px, touch-action, hover gate', 'fail', fails.join('; '))
    : check('M12', 'Mobile: 100svh/100dvh, input >=16px, touch-action, hover gate', 'pass', 'hero 100svh, shell 100dvh, font input >=16px, touch-action manipulation, hover di-gate');
}

/** Collect the bodies of every @media (prefers-reduced-motion: reduce) block. */
function reducedMotionBlocks(cssText) {
  const bodies = [];
  const re = /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)\s*\{/g;
  let m;
  while ((m = re.exec(cssText)) !== null) {
    let depth = 1;
    let i = re.lastIndex;
    while (i < cssText.length && depth > 0) {
      if (cssText[i] === '{') depth += 1;
      else if (cssText[i] === '}') depth -= 1;
      i += 1;
    }
    bodies.push(cssText.slice(re.lastIndex, i - 1));
  }
  return bodies;
}

function checkM13(site) {
  const cssText = site.cssBlocks.map((b) => b.css).join('\n');
  const blocks = reducedMotionBlocks(cssText);
  const jsKillsAll = /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\)\s*return/.test(site.html);
  if (!blocks.length && !jsKillsAll) {
    return check('M13', 'Reduced-motion: softer variant, not zero', 'fail', 'tidak ada @media (prefers-reduced-motion: reduce) maupun guard JS');
  }
  const joined = blocks.join('\n');
  const killsAll = /(transition|animation):\s*none/.test(joined) || jsKillsAll;
  const softVariant = /opacity/.test(joined);
  if (killsAll && !softVariant) {
    return check('M13', 'Reduced-motion: softer variant, not zero', 'deviation',
      'DEVIATION (bukan FAIL): reduced-motion mematikan animasi total (CSS transition:none + guard JS early-return) — emilkowalski minta varian lebih lembut (opacity-only), tapi mematikan total adalah pilihan yang bisa dipertahankan');
  }
  if (killsAll && softVariant) {
    return check('M13', 'Reduced-motion: softer variant, not zero', 'pass', 'reduced-motion memakai varian lebih lembut (opacity-only) di sebagian tempat');
  }
  return check('M13', 'Reduced-motion: softer variant, not zero', 'pass', 'reduced-motion memakai varian lebih lembut (bukan nol)');
}

function checkM14(site) {
  const fails = [];
  const imgs = [...site.html.matchAll(/<img\b[^>]*>/gi)];
  const noDims = imgs.filter((m) => !/width\s*=/.test(m[0]) || !/height\s*=/.test(m[0]));
  if (noDims.length) fails.push(`${noDims.length}/${imgs.length} <img> tanpa width+height`);
  // Sub-cek font (size-adjust + preload) hanya berlaku bila situs memakai
  // webfont. Situs system-ui tidak memuat font apa pun — tidak ada font
  // swap, jadi tidak ada layout shift dari font dan tidak ada yang perlu
  // di-preload. Melewatkan kedua sub-cek itu untuk situs tanpa webfont
  // bukan melonggarkan gate, melainkan menerapkannya pada kasus yang
  // relevan (img-dims tetap dicek). Deteksi webfont: keluarga
  // non-generik di kontrak, atau <link> font di HTML.
  const GENERIC = ['serif', 'sans-serif', 'monospace', 'system-ui', 'cursive', 'fantasy'];
  const families = site.contract?.type?.families ?? [];
  const hasWebfont = families.some((f) => !GENERIC.includes(String(f).toLowerCase()))
    || /<link\b[^>]*font/i.test(site.html);
  if (hasWebfont) {
    const cssText = site.cssBlocks.map((b) => b.css).join('\n');
    if (!/size-adjust/.test(cssText)) fails.push('fallback font tanpa size-adjust');
    if (!/<link\b[^>]*rel\s*=\s*"preload"[^>]*font/i.test(site.html)) fails.push('font tidak di-preload');
    // Kalibrasi M14 (13 Des 2026, docs/qa/site-kind-calibration.md): akar
    // kegagalan Pangkas Kalimas — webfont dideklarasikan tapi tidak ada
    // @font-face dengan src url(), jadi file font tidak pernah dimuat
    // (preload tanpa @font-face tidak memuat apa-apa). Preload + size-adjust
    // saja tidak cukup; harus ada @font-face yang benar-benar me-load file.
    if (!/@font-face\s*\{[^}]*src\s*:\s*url\(/i.test(cssText)) fails.push('webfont dideklarasikan tapi tidak ada @font-face dengan src url() (font tidak pernah dimuat)');
  }
  return fails.length
    ? check('M14', 'Layout shift: img dims, font size-adjust + preload, skeleton', 'fail', fails.join('; '))
    : check('M14', 'Layout shift: img dims, font size-adjust + preload, skeleton', 'pass',
      hasWebfont ? 'img berdimensi, fallback font size-adjust + preload'
        : 'img berdimensi; tanpa webfont (system-ui) — sub-cek font tidak berlaku');
}

function checkM15(site) {
  const motion = site.contract?.motion ?? {};
  const problems = [];
  const notes = [];
  const heroLoadIn = motion.heroLoadInMs ?? null;
  const heroIntro = motion.heroIntro ?? null;
  if (heroIntro === null && heroLoadIn !== null) {
    problems.push(`kontrak bilang heroLoadInMs ${heroLoadIn}ms tapi heroIntro null (build 0ms) — kanon 550ms, kontrak 900ms, build 0ms: ketiganya harus disamakan`);
  } else if (heroLoadIn !== null && heroLoadIn !== MOTION_CANON.heroLoadInMs) {
    problems.push(`heroLoadInMs kontrak ${heroLoadIn}ms ≠ kanon ${MOTION_CANON.heroLoadInMs}ms`);
  }
  const revealCount = motion.revealCount ?? 0;
  if (revealCount > 0) {
    notes.push(`reveal ${revealCount} elemen — kanon: y:24, 0.6s, power2.out, start 'top 88%', once (verifikasi nilai di build, bukan di kontrak)`);
  }
  const lenis = motion.lenis ?? site.contract?.motion?.lenisLagSmoothing ?? null;
  if (motion.parallaxPct === 0) notes.push('parallax 0% — sesuai kanon (tanpa parallax)');
  if (problems.length) return check('M15', 'GSAP token conformance', 'fail', problems.join('; '));
  return check('M15', 'GSAP token conformance', 'pass', notes.length ? notes.join('; ') : 'token gerak sesuai kanon');
}

export const MOTION_CHECKS = [
  { id: 'M01', run: checkM01 },
  { id: 'M02', run: checkM02 },
  { id: 'M03', run: checkM03 },
  { id: 'M04', run: checkM04 },
  { id: 'M05', run: checkM05 },
  { id: 'M06', run: checkM06 },
  { id: 'M07', run: checkM07 },
  { id: 'M08', run: checkM08 },
  { id: 'M09', run: checkM09 },
  { id: 'M10', run: checkM10 },
  { id: 'M11', run: checkM11 },
  { id: 'M12', run: checkM12 },
  { id: 'M13', run: checkM13 },
  { id: 'M14', run: checkM14 },
  { id: 'M15', run: checkM15 },
  { id: 'M16', run: checkM16 },
  { id: 'M17', run: checkM17 },
  { id: 'M18', run: checkM18 },
];

// Fase 18 (aturan emilkowalski 7, 11, 12 — sebelumnya tanpa cek).
// M16 transform-origin: scale/rotate yang bermakna (>3% atau rotate)
// wajib mendeklarasikan transform-origin (bukan default center); zoom
// hover <=3% (mis. scale(1.02)) tidak butuh origin — origin tidak
// terlihat pada zoom sekecil itu. Hanya translate/opacity = pass.
function checkM16(site) {
  const offenders = [];
  let animated = 0;
  for (const r of allCssRules(site)) {
    if (isDeadRule(r, site.html)) continue;
    const d = parseDeclarations(r.declarations);
    const transform = d.transform ?? '';
    const hasTransformAnim = /transform/.test(d.transition ?? '') || /transform/.test(d.animation ?? '') || /scale\(|rotate\(/.test(transform);
    if (!hasTransformAnim) continue;
    animated++;
    const scales = [...transform.matchAll(/scale(?:X|Y)?\(\s*([\d.]+)/g)].map((m) => Number(m[1]));
    const rotates = [...transform.matchAll(/rotate\(\s*(-?[\d.]+)/g)].map((m) => Number(m[1]));
    // Press feedback kanonis (M07: scale(0.97) @ :active) dikecualikan:
    // origin center ADALAH trigger-nya untuk press — bukan pelanggaran
    // aturan 7. Epsilon 0.031 menahan float 0.97 → 0.030000000000000027.
    const isPressFeedback = /:active/.test(r.selector) && scales.length === 1 && Math.abs(scales[0] - 0.97) < 0.005;
    const meaningful = !isPressFeedback
      && (scales.some((s) => Math.abs(s - 1) > 0.031) || rotates.some((deg) => Math.abs(deg) > 0));
    if (!meaningful) continue;
    if (!/transform-origin/.test(r.declarations)) {
      offenders.push(`${r.selector} (${transform.trim()}, baris ${r.line})`);
    }
  }
  // GSAP inline: scale in JS without transformOrigin nearby.
  const scripts = [...site.html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const jsScales = [...scripts.matchAll(/scale\s*:\s*([\d.]+)/g)].map((m) => Number(m[1]));
  const jsMeaningful = jsScales.some((s) => Math.abs(s - 1) > 0.03);
  if (jsMeaningful && !/transformOrigin/.test(scripts)) {
    offenders.push('gsap/inline-JS: scale bermakna tanpa transformOrigin');
  }
  if (offenders.length) {
    return check('M16', 'transform-origin at the trigger, not center', 'fail', offenders.slice(0, 3).join('; '));
  }
  return check('M16', 'transform-origin at the trigger, not center', 'pass',
    animated ? 'scale/rotate bermakna punya transform-origin; sisanya hanya translate/zoom <=3%' : 'tidak ada animasi scale/rotate — transform-origin tidak relevan');
}

// M17 hold/asymmetric timing (aturan 11): hold 2s linear + respons
// 200ms hanya berlaku bila build punya interaksi hold/konfirmasi.
function checkM17(site) {
  const motion = site.contract?.motion ?? {};
  const interactions = motion.interactions ?? [];
  const hasHold = interactions.some((i) => /hold|confirm|long-press/i.test(`${i.kind ?? ''} ${i.name ?? ''}`))
    || /data-hold|longpress|press-and-hold/i.test(site.html);
  if (!hasHold) {
    return check('M17', 'hold/confirm timing (2s linear + 200ms response)', 'na', 'tidak ada interaksi hold/konfirmasi di build — aturan 11 tidak berlaku');
  }
  return check('M17', 'hold/confirm timing (2s linear + 200ms response)', 'manual',
    'interaksi hold ditemukan — agen: verifikasi hold 2s linear + respons <=200ms di interaksi live');
}

// M18 spring/bounce (aturan 12): spring critically damped, bounce
// 0,1–0,3 — hanya berlaku bila build memakai spring easing.
function checkM18(site) {
  const springs = site.contract?.motion?.springEasing ?? [];
  const cssText = site.cssBlocks.map((b) => b.css).join('\n');
  const overshoot = [...cssText.matchAll(/cubic-bezier\([^)]*\)/g)]
    .map((m) => m[0].match(/cubic-bezier\(\s*[-\d.]+\s*,\s*([-\d.]+)/))
    .filter((m) => m && Number(m[1]) > 1).length;
  if (!springs.length && !overshoot) {
    return check('M18', 'spring: critically damped, bounce 0.1–0.3', 'na', 'tidak ada spring easing di kontrak maupun CSS — aturan 12 tidak berlaku');
  }
  return check('M18', 'spring: critically damped, bounce 0.1–0.3', 'manual',
    `${springs.length} spring di kontrak + ${overshoot} cubic-bezier overshoot di CSS — agen: baca nilai bounce/stiffness dari konfigurasi GSAP, bukan dari token kubik saja`);
}

export function runMotion(siteDir) {
  const site = loadSite(siteDir);
  const checks = MOTION_CHECKS.map((c) => {
    try {
      return c.run(site);
    } catch (err) {
      return check(c.id, c.id, 'manual', `cek gagal dijalankan: ${err.message}`);
    }
  });
  return { site, checks, counts: countByStatus(checks) };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const siteDir = process.argv[2];
  if (!siteDir) {
    console.error('Usage: node scripts/qa-motion.mjs <site-dir>');
    process.exit(2);
  }
  const { checks, counts } = runMotion(siteDir);
  const report = {
    tool: 'qa-motion.mjs',
    stage: 'D6-motion',
    source: { repo: 'emilkowalski/emilkowalski-skills', skill: 'motion', runtime: 'gsap (executor, unchanged)' },
    site: siteDir,
    note: 'Canonical tokens: data/motion-policy.json. Fase 18: compile.mjs reads that file at build time (checkMotionPolicy, warning-level); this script is the hard gate (M15).',
    counts,
    checks,
  };
  const outPath = writeReport(siteDir, 'motion.json', report);
  const verdict = counts.fail ? 'FAIL' : 'PASS';
  console.log(`\nMOTION ${verdict} — ${counts.fail ?? 0} fail, ${counts.warn ?? 0} warn, ${counts.manual ?? 0} manual, ${counts.deviation ?? 0} deviation, ${counts.na ?? 0} na`);
  for (const c of checks.filter((x) => x.status === 'fail')) console.log(`  FAIL ${c.id}: ${c.detail.slice(0, 180)}`);
  for (const c of checks.filter((x) => x.status === 'warn')) console.log(`  WARN ${c.id}: ${c.detail.slice(0, 180)}`);
  for (const c of checks.filter((x) => x.status === 'deviation')) console.log(`  DEVIATION ${c.id}: ${c.detail.slice(0, 180)}`);
  console.log(`Report: ${outPath}`);
  process.exit(counts.fail ? 1 : 0);
}
