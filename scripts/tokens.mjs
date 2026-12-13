#!/usr/bin/env node
/**
 * tokens.mjs — ADES-Muse Fase 15 Bagian C, tahap D2 (pola & token UX).
 *
 * ui-ux-pro-max-skill (nextlevelbuilder/ui-ux-pro-max-skill, MIT,
 * v2.15.0, komit 24355cfc) as the token source: 3-layer architecture
 * (primitive → semantic → component) + W3C DTCG export + contrast
 * that is COMPUTED, not claimed (design_system.py: _relative_luminance,
 * _contrast_ratio, _derive_dark_palette/_derive_light_palette).
 *
 * What this script does:
 * - Reads a Visual Contract's palette.tokens and builds a DTCG token
 *   file (tokens.json) + a CSS :root file (tokens.css):
 *   - primitive: every contract token, verbatim (name + hex).
 *   - semantic: one token per role, resolved deterministically from
 *     the contract's colorRoles.roles (brand / signal / background /
 *     surface / text / muted / on-signal / on-dark / field / wa).
 *     A semantic token is a DTCG reference ({color.primitive.X}),
 *     never a second copy of a hex — one source of truth.
 *   - component: the small fixed ADES mapping (button-primary,
 *     link, heading, body-text, caption, header, hero, card,
 *     input, focus-ring) pointing at semantic tokens. This mapping
 *     is ADES's, not pro-max's — pro-max has no ADES component
 *     inventory (duel D2 §2.2.1).
 *   - light theme: the SAME primitives with the semantic roles
 *     remapped (background = lightest token, text = darkest token,
 *     surface = second-lightest). This is ADES's derivation, NOT
 *     pro-max's _derive_light_palette (whose exact algorithm the
 *     audit did not extract) — the file says so. Contrast is
 *     recomputed for the light theme too, never assumed from the
 *     dark theme (pro-max rule: "dark-mode pairs tested separately").
 *   - type + spacing: from the contract's type/scale/spacing, plus
 *     the 4pt spacing scale (4/8/16/24/32/48/64).
 *   - radius: NOT emitted — no contract declares a radius, and this
 *     script does not invent one. Add a radius scale to the contract
 *     first (see docs/qa/token-compiler-spec.md).
 * - Verifies every contrast pair the contract CLAIMS (palette.contrast)
 *   by recomputing it with the repo's contrast module: a claimed ratio
 *   that differs by more than 0.05, or a pair that fails its size
 *   threshold, FAILS the run (exit 1) and writes nothing.
 * - Verifies the semantic pairs it derives (text/background,
 *   muted/background, on-signal/signal, on-dark/brand) the same way.
 * - --check mode: drift detection — an existing tokens.json must match
 *   the contract's primitives exactly (name + hex) and its semantic
 *   pairs must still pass; otherwise exit 1. The token file is the
 *   compiler's source of truth, so drift is a failure, not a warning.
 *
 * Compiler wiring (minimal, real — see docs/qa/token-compiler-spec.md):
 * compileContract(contract, content, { tokens }) emits the :root
 * palette vars from tokens.primitive instead of the contract's flat
 * tokens, and THROWS on any mismatch. bin/ades.mjs build accepts
 * --tokens <tokens.json>. Full wiring (cssFor reading tokens.json by
 * default, semantic --c-* vars from tokens.semantic) is recorded as
 * debt in the spec — this script + the option is the part that runs.
 *
 * Usage:
 *   node scripts/tokens.mjs <contract.json> [--out <dir>] [--check]
 *   Writes <out>/tokens.json + <out>/tokens.css. Exit 0 on success,
 *   1 on a contrast failure or drift, 2 on usage error.
 *   --check reads <out>/tokens.json (or --tokens <file>) and verifies
 *   it against the contract without writing.
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio } from '../src/compiler/contrast.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

export const TOKENS_VERSION = 1;

const SHORT_ROLES = ['brand', 'signal', 'background', 'text'];

export function shortRoleOf(token, roles = {}) {
  if (roles[token?.name]) return roles[token.name];
  const role = String(token?.role ?? '');
  if (SHORT_ROLES.includes(role)) return role;
  const prose = `${token?.role ?? ''} ${token?.roleText ?? ''}`;
  if (/brand/i.test(prose)) return 'brand';
  if (/signal|accent/i.test(prose)) return 'signal';
  if (/background|field/i.test(prose)) return 'background';
  return 'text';
}

function lum(hex) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const [r, g, b] = p(hex);
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Best-contrast partner for `hex` among `candidates` (by name). */
function bestContrast(hex, candidates) {
  let best = null;
  let bestRatio = -1;
  for (const c of candidates) {
    const r = contrastRatio(hex, c.hex);
    if (r !== null && r > bestRatio) { bestRatio = r; best = c; }
  }
  return best ? { name: best.name, hex: best.hex, ratio: Math.round(bestRatio * 100) / 100 } : null;
}

/**
 * Build the DTCG token object from a contract. Pure. Throws on a
 * contract without tokens. Returns { tokens, problems[] } where
 * problems are contrast failures (empty = all pass).
 */
export function buildTokens(contract) {
  const declared = contract?.palette?.tokens ?? [];
  if (!Array.isArray(declared) || declared.length === 0) {
    throw new Error('kontrak tidak mendeklarasikan palette.tokens — token tidak bisa dibangun dari ketiadaan (Fase 14 B-01)');
  }
  const roles = contract?.colorRoles?.roles ?? {};
  const withRoles = declared.map((t) => ({ ...t, shortRole: shortRoleOf(t, roles) }));
  const byRole = (role) => withRoles.filter((t) => t.shortRole === role);
  const byName = (name) => withRoles.find((t) => t.name === name);

  const primitive = {};
  for (const t of withRoles) {
    primitive[t.name] = { $value: t.hex.toUpperCase(), $type: 'color', $description: t.roleText ?? t.role ?? '' };
  }

  // --- Semantic resolution ----------------------------------------------
  // Text on a background is chosen by CONTRAST, not by role name alone:
  // the fixture design's primary body text is ground (a brand-role token,
  // 14.35:1 on canvas), while muted (the text-role token) is the
  // secondary text. Picking "text" from text-role tokens only would make
  // muted = field (1.12:1 on canvas) and fail the build — found live
  // 12 Des (dulu: white 1.12:1 on paper).
  const pickTextOn = (bgHex, exclude = []) => {
    const cands = withRoles.filter((t) => !exclude.includes(t.name) && t.hex.toUpperCase() !== bgHex.toUpperCase());
    let best = null;
    let bestRatio = -1;
    for (const c of cands) {
      const r = contrastRatio(c.hex, bgHex);
      if (r !== null && r > bestRatio) { bestRatio = r; best = c; }
    }
    return best;
  };
  const lightest = [...withRoles].sort((a, b) => lum(b.hex) - lum(a.hex));
  const darkest = [...withRoles].sort((a, b) => lum(a.hex) - lum(b.hex));
  const brand = byRole('brand')[0] ?? darkest[0];
  const signal = byRole('signal').find((t) => t.name.toLowerCase() !== 'wa') ?? byRole('signal')[0];
  const wa = byName('wa') ?? null;
  const backgrounds = byRole('background');
  const background = backgrounds.find((t) => lum(t.hex) > 0.5) ?? lightest.find((t) => t.shortRole === 'background') ?? lightest[0];
  const surface = backgrounds.find((t) => t.name !== background.name) ?? brand;
  const textToken = pickTextOn(background.hex, [background.name]);
  // Muted prefers a TEXT-role token that passes on the background
  // (muted on canvas, 4.94:1) — picking best-contrast overall would
  // return a dark field token (band, 11.91:1) as "muted", which is
  // wrong: muted is secondary TEXT, not a field.
  const pickMutedOn = (bgHex, textName) => {
    const textRole = withRoles.filter((t) => t.shortRole === 'text' && t.name !== textName);
    const passing = textRole
      .map((t) => ({ t, r: contrastRatio(t.hex, bgHex) ?? 0 }))
      .filter((x) => x.r >= 4.5)
      .sort((a, b) => b.r - a.r);
    if (passing.length > 0) return passing[0].t;
    return pickTextOn(bgHex, [textName].filter(Boolean));
  };
  const muted = pickMutedOn(background.hex, textToken?.name);
  // on-signal: prefer a dedicated "<signal>-ink" token when it passes
  // (arunika amber-ink, 8.41:1 on amber), else the best-contrast token.
  let onSignal = null;
  if (signal) {
    const dedicated = byName(`${signal.name}-ink`);
    if (dedicated && (contrastRatio(dedicated.hex, signal.hex) ?? 0) >= 4.5) onSignal = dedicated;
    else onSignal = bestContrast(signal.hex, withRoles) ? byName(bestContrast(signal.hex, withRoles).name) : null;
  }
  const onDark = lightest[0];
  // Field: token bernama `field` (kosakata Fase 24 A1/C4 — dulu `white`);
  // fallback `white` untuk kontrak lama yang masih bernama begitu.
  const field = byName('field') ?? byName('white') ?? lightest.find((t) => t.shortRole === 'background') ?? lightest[0];

  const ref = (name) => `{color.primitive.${name}}`;
  const semantic = {
    brand: { $value: ref(brand.name), $type: 'color' },
    signal: signal ? { $value: ref(signal.name), $type: 'color' } : undefined,
    background: { $value: ref(background.name), $type: 'color' },
    surface: { $value: ref(surface.name), $type: 'color' },
    text: textToken ? { $value: ref(textToken.name), $type: 'color' } : undefined,
    muted: muted ? { $value: ref(muted.name), $type: 'color' } : undefined,
    'on-signal': onSignal ? { $value: ref(onSignal.name), $type: 'color' } : undefined,
    'on-dark': { $value: ref(onDark.name), $type: 'color' },
    field: { $value: ref(field.name), $type: 'color' },
  };
  if (wa) semantic.wa = { $value: ref(wa.name), $type: 'color' };
  for (const k of Object.keys(semantic)) if (semantic[k] === undefined) delete semantic[k];

  // Light theme: same primitives, roles remapped (documented ADES
  // derivation — NOT pro-max's _derive_light_palette, whose exact
  // algorithm the audit did not extract).
  const lightBackground = lightest[0];
  const lightText = darkest[0];
  const lightSurface = lightest.find((t) => t.name !== lightBackground.name) ?? lightBackground;
  const lightMuted = pickMutedOn(lightBackground.hex, lightText.name) ?? lightText;
  const light = {
    background: { $value: ref(lightBackground.name), $type: 'color' },
    surface: { $value: ref(lightSurface.name), $type: 'color' },
    text: { $value: ref(lightText.name), $type: 'color' },
    muted: { $value: ref(lightMuted.name), $type: 'color' },
    signal: signal ? { $value: ref(signal.name), $type: 'color' } : undefined,
    brand: { $value: ref(brand.name), $type: 'color' },
    'on-signal': onSignal ? { $value: ref(onSignal.name), $type: 'color' } : undefined,
  };
  for (const k of Object.keys(light)) if (light[k] === undefined) delete light[k];

  const component = {
    'button-primary-bg': { $value: '{color.semantic.signal}', $type: 'color' },
    'button-primary-text': { $value: '{color.semantic.on-signal}', $type: 'color' },
    'button-secondary-bg': { $value: '{color.semantic.background}', $type: 'color' },
    'button-secondary-text': { $value: '{color.semantic.text}', $type: 'color' },
    link: { $value: '{color.semantic.signal}', $type: 'color' },
    heading: { $value: '{color.semantic.text}', $type: 'color' },
    'body-text': { $value: '{color.semantic.text}', $type: 'color' },
    caption: { $value: '{color.semantic.muted}', $type: 'color' },
    header: { $value: '{color.semantic.brand}', $type: 'color' },
    hero: { $value: '{color.semantic.brand}', $type: 'color' },
    card: { $value: '{color.semantic.surface}', $type: 'color' },
    input: { $value: '{color.semantic.field}', $type: 'color' },
    'focus-ring': { $value: '{color.semantic.text}', $type: 'color' },
  };

  const type = contract.type ?? {};
  const scale = type.scale ?? {};
  // Fase 24 (A6): HAPUS default diam-diam generator token. Kontrak tanpa
  // deklarasi type HARUS gagal dengan pesan jelas (fail-closed) — dulu
  // kontrak seperti itu diam-diam memakai sistem tipe Roda Pagi
  // (families ['system-ui'], basePx 17, labelMinPx 12, letterSpacingEm
  // 0.12, h1 clamp v13). Nilai-nilai itu tidak diganti (A4: BELUM
  // DIPUTUSKAN — tidak ada angka referensi); yang dihapus adalah
  // PEMAKAIANNYA sebagai fallback diam-diam. Kontrak yang mendeklarasikan
  // type lengkap (seperti semua kontrak contoh + fixture) tidak berubah.
  const requireType = (ok, what) => {
    if (!ok) throw new Error(`kontrak tidak mendeklarasikan type.${what} — token tidak bisa dibangun dari ketiadaan (Fase 24 A6, fail-closed: deklarasikan ${what} di kontrak, jangan andalkan default)`);
  };
  requireType(Array.isArray(type.families) && type.families.length >= 1 && type.families.every((f) => typeof f === 'string' && f.length > 0), 'families');
  requireType(typeof scale.basePx === 'number' && scale.basePx > 0, 'scale.basePx');
  requireType(typeof scale.h1 === 'string' && scale.h1.length > 0, 'scale.h1');
  requireType(typeof scale.h2 === 'string' && scale.h2.length > 0, 'scale.h2');
  requireType(typeof type.bodyMinPx === 'number' && type.bodyMinPx > 0, 'bodyMinPx');
  requireType(typeof type.labelMinPx === 'number' && type.labelMinPx > 0, 'labelMinPx');
  requireType(typeof type.label?.letterSpacingEm === 'number', 'label.letterSpacingEm');
  const spacing = {
    base: { $value: '4', $type: 'dimension' },
    scale: { $value: [4, 8, 16, 24, 32, 48, 64].map((n) => `${n}px`), $type: 'dimension' },
    // A7 (BELUM DIPUTUSKAN — bukti tidak ditemukan): fallback 20
    // dipertahankan apa adanya; jangan ganti diam-diam tanpa provenance.
    gutter: { $value: `${contract.spacing?.minSideGutterPx ?? 20}px`, $type: 'dimension' },
  };

  const tokens = {
    $schema: 'ades-dtcg',
    version: TOKENS_VERSION,
    source: {
      contract: contract.project ?? '(kontrak tanpa nama proyek)',
      generator: 'scripts/tokens.mjs (Fase 15C D2)',
      upstream: 'ui-ux-pro-max-skill design_system.py: arsitektur 3 lapis + DTCG + kontras dihitung (MIT, v2.15.0, 24355cfc)',
      lightThemeDerivation: 'ADES: remap peran pada primitif yang sama (background = token paling terang, text = token paling gelap). BUKAN _derive_light_palette pro-max — algoritma persisnya tidak diekstrak audit; bila pro-max diverifikasi, ganti derivasi ini dan catat.',
      radius: 'TIDAK ADA: tidak ada kontrak yang mendeklarasikan radius — script ini tidak mengarang skala radius.',
    },
    color: { primitive, semantic, component, light },
    font: {
      display: { $value: String(type.families[0]), $type: 'fontFamily' },
      text: { $value: String(type.families[1] ?? type.families[0]), $type: 'fontFamily' },
      basePx: { $value: `${scale.basePx}px`, $type: 'dimension' },
      h1: { $value: String(scale.h1), $type: 'dimension' },
      h2: { $value: String(scale.h2), $type: 'dimension' },
      bodyMinPx: { $value: `${type.bodyMinPx}px`, $type: 'dimension' },
      labelMinPx: { $value: `${type.labelMinPx}px`, $type: 'dimension' },
      labelLetterSpacingEm: { $value: String(type.label.letterSpacingEm), $type: 'number' },
    },
    spacing,
  };

  // --- Contrast verification ---------------------------------------------
  const problems = [];
  const resolvePrimitive = (refStr) => {
    const m = /^\{color\.primitive\.([^}]+)\}$/.exec(refStr ?? '');
    return m ? primitive[m[1]]?.$value ?? null : null;
  };
  const checkPair = (label, fgRef, bgRef, threshold) => {
    const fg = resolvePrimitive(fgRef);
    const bg = resolvePrimitive(bgRef);
    if (!fg || !bg) return;
    const ratio = contrastRatio(fg, bg);
    if (ratio === null) return;
    if (ratio < threshold) {
      problems.push(`${label}: ${fg} on ${bg} = ${ratio.toFixed(2)}:1, butuh >= ${threshold}:1`);
    }
  };
  // (a) Every pair the contract CLAIMS: recompute, compare, threshold.
  for (const pair of contract.palette?.contrast ?? []) {
    const textHex = (pair.text ?? '').match(/#[0-9a-fA-F]{6}\b/)?.[0] ?? null;
    const bgHex = (pair.background ?? '').match(/#[0-9a-fA-F]{6}\b/)?.[0] ?? null;
    if (!textHex || !bgHex) { problems.push(`pasangan klaim tanpa hex: ${JSON.stringify(pair)}`); continue; }
    const ratio = contrastRatio(textHex, bgHex);
    if (ratio === null) { problems.push(`pasangan klaim hex tak valid: ${pair.text} / ${pair.background}`); continue; }
    if (Math.abs(ratio - Number(pair.ratio ?? NaN)) > 0.05) {
      problems.push(`klaim ${pair.text} on ${pair.background}: diklaim ${pair.ratio}, dihitung ${ratio.toFixed(2)}`);
    }
    const threshold = String(pair.size ?? '').startsWith('large') ? 3 : 4.5;
    if (ratio < threshold) {
      problems.push(`klaim ${pair.text} on ${pair.background}: ${ratio.toFixed(2)}:1 < ${threshold}:1 (${pair.size ?? 'normal'})`);
    }
  }
  // (b) Semantic pairs the token file itself derives.
  checkPair('semantic text/background', semantic.text?.$value, semantic.background?.$value, 4.5);
  if (semantic.muted && semantic.muted.$value !== semantic.text?.$value) {
    checkPair('semantic muted/background', semantic.muted.$value, semantic.background?.$value, 4.5);
  }
  if (signal && semantic['on-signal']) checkPair('semantic on-signal/signal', semantic['on-signal'].$value, semantic.signal?.$value, 4.5);
  checkPair('semantic on-dark/brand', semantic['on-dark'].$value, semantic.brand?.$value, 4.5);
  // (c) Light theme pairs (tested separately, never assumed from dark).
  checkPair('light text/background', light.text.$value, light.background.$value, 4.5);
  checkPair('light muted/background', light.muted.$value, light.background.$value, 4.5);
  if (signal) checkPair('light on-signal/signal', light['on-signal']?.$value, light.signal?.$value, 4.5);

  return { tokens, problems };
}

/** Render tokens.json as a :root CSS file (primitive + semantic + type + spacing). */
export function tokensCss(tokens) {
  const lines = [':root{'];
  const resolveRef = (v) => String(v)
    .replace(/\{color\.primitive\.([^}]+)\}/g, (_, n) => `var(--color-primitive-${n})`)
    .replace(/\{color\.semantic\.([^}]+)\}/g, (_, n) => `var(--color-${n})`);
  const flat = (obj, prefix, out) => {
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === 'object' && '$value' in v) {
        if (Array.isArray(v.$value)) {
          v.$value.forEach((item, i) => out.push(`  --${prefix}${k}-${i}:${resolveRef(item)};`));
        } else {
          out.push(`  --${prefix}${k}:${resolveRef(v.$value)};`);
        }
      } else if (v && typeof v === 'object') {
        flat(v, `${prefix}${k}-`, out);
      }
    }
  };
  const out = [];
  flat(tokens.color?.primitive ?? {}, 'color-primitive-', out);
  flat(tokens.color?.semantic ?? {}, 'color-', out);
  flat(tokens.color?.component ?? {}, 'color-component-', out);
  flat(tokens.font ?? {}, 'font-', out);
  flat(tokens.spacing ?? {}, 'spacing-', out);
  lines.push(...out);
  lines.push('}');
  return `${lines.join('\n')}\n`;
}

/** Verify an existing tokens.json against a contract (drift detection).
 * Compares primitives (name + hex), semantic refs, component refs and
 * the light theme against a fresh build from the same contract. Any
 * difference is drift — the token file is the compiler's source of
 * truth, so drift fails, it is not a warning. */
export function checkTokensDrift(contract, tokens) {
  const problems = [];
  const declared = contract?.palette?.tokens ?? [];
  const prim = tokens?.color?.primitive ?? {};
  for (const t of declared) {
    const p = prim[t.name];
    if (!p) problems.push(`primitive hilang: ${t.name}`);
    else if (String(p.$value ?? '').toUpperCase() !== String(t.hex).toUpperCase()) {
      problems.push(`primitive drift: ${t.name} kontrak ${t.hex} vs tokens ${p.$value}`);
    }
  }
  for (const name of Object.keys(prim)) {
    if (!declared.some((t) => t.name === name)) problems.push(`primitive berlebih (tidak ada di kontrak): ${name}`);
  }
  if (!tokens?.color?.light) problems.push('tema terang (color.light) hilang');
  const fresh = buildTokens(contract).tokens;
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  for (const layer of ['semantic', 'component', 'light']) {
    if (!same(tokens?.color?.[layer], fresh.color[layer])) {
      problems.push(`color.${layer} tidak cocok dengan hasil build baru dari kontrak — regenerate tokens.json`);
    }
  }
  return problems;
}

function main(argv) {
  const args = argv.slice(2);
  const positional = [];
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--out') opts.out = args[++i];
    else if (a === '--tokens') opts.tokens = args[++i];
    else if (a === '--check') opts.check = true;
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/tokens.mjs <contract.json> [--out <dir>] [--check] [--tokens <tokens.json>]');
      process.exit(0);
    } else if (a.startsWith('--')) {
      console.error(`unknown flag ${a}`);
      process.exit(2);
    } else positional.push(a);
  }
  if (positional.length !== 1) {
    console.error('Usage: node scripts/tokens.mjs <contract.json> [--out <dir>] [--check]');
    process.exit(2);
  }
  const contractPath = resolve(positional[0]);
  if (!existsSync(contractPath)) {
    console.error(`kontrak tidak ditemukan: ${contractPath}`);
    process.exit(1);
  }
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  const outDir = resolve(opts.out ?? dirname(contractPath));

  if (opts.check) {
    const tokensPath = resolve(opts.tokens ?? join(outDir, 'tokens.json'));
    if (!existsSync(tokensPath)) {
      console.error(`TOKENS CHECK FAIL: ${tokensPath} tidak ada — jalankan tanpa --check dulu`);
      process.exit(1);
    }
    const tokens = JSON.parse(readFileSync(tokensPath, 'utf8'));
    const problems = checkTokensDrift(contract, tokens);
    if (problems.length > 0) {
      console.error('TOKENS CHECK FAIL (drift):');
      for (const p of problems) console.error(`  - ${p}`);
      process.exit(1);
    }
    console.log(`TOKENS CHECK OK: ${tokensPath} cocok dengan kontrak (${(contract.palette?.tokens ?? []).length} primitif, tema terang ada)`);
    process.exit(0);
  }

  let built;
  try {
    built = buildTokens(contract);
  } catch (e) {
    console.error(`TOKENS FAIL: ${e.message}`);
    process.exit(1);
  }
  if (built.problems.length > 0) {
    console.error('TOKENS FAIL (kontras):');
    for (const p of built.problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  mkdirSync(outDir, { recursive: true });
  const jsonPath = join(outDir, 'tokens.json');
  const cssPath = join(outDir, 'tokens.css');
  writeFileSync(jsonPath, `${JSON.stringify(built.tokens, null, 2)}\n`);
  writeFileSync(cssPath, tokensCss(built.tokens));
  const primCount = Object.keys(built.tokens.color.primitive).length;
  console.log(`TOKENS OK: ${primCount} primitif, ${Object.keys(built.tokens.color.semantic).length} semantik, ${Object.keys(built.tokens.color.component).length} komponen, tema terang + ${built.tokens.color.light ? 'ada' : 'tidak ada'} -> ${jsonPath} + ${cssPath}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv);
}
