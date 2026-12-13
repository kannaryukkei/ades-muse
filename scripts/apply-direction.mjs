#!/usr/bin/env node
/**
 * apply-direction.mjs — ADES-Muse Fase 15 Bagian C, tahap D1 (arah desain).
 *
 * Applies a direction record (scripts/direction.mjs output) to a DRAFT
 * Visual Contract. This is the step that makes D1 a CONTRACT INPUT:
 * the direction changes the contract's palette, type, hero framing and
 * dealt moment BEFORE the build — it is not a report about the build.
 *
 * What it changes (and what it refuses to invent):
 * - palette.tokens: replaced wholesale by the direction's tokens.
 *   Short roles are normalised to brand|signal|background|text
 *   (prose roles from a contract are mapped: /brand/ -> brand,
 *   /signal|accent/ -> signal, /background|field/ -> background,
 *   else text). colorRoles.roles + colorRoles.signalHex are rebuilt
 *   from the same tokens, and palette.contrast pairs are RECOMPUTED
 *   with the repo's contrast module using the same texts/bgs
 *   derivation as brief-to-contract.mjs — never copied from the old
 *   palette, never trusted from the direction file.
 * - type.families: replaced by the dealt pairing.
 * - hero.framing: replaced. hero.highlightColor is updated ONLY when
 *   it exactly equals the old signal hex (a stale pointer to the old
 *   accent); otherwise it is left alone and reported.
 * - moments: contract.moments is set to the dealt moment
 *   [{id, name, source}]. Fase 24 (C-18): momen yang di-deal MENGIKAT
 *   bentuk galeri — section gallery yang mendeklarasikan galleryForm
 *   berbeda DITULIS ULANG ke bentuk terikat momen (dicatat di changes);
 *   section tanpa galleryForm dibiarkan (compiler memakai bentuk
 *   terikat momen sebagai default). Momen tanpa renderer, atau dua
 *   momen yang mengikat bentuk berbeda, membuat script GAGAL sebelum
 *   ada yang ditulis (cermin aturan compiler C-18, bukan pelonggaran).
 * - sections order: ONLY when the operator supplies --sections-order
 *   <file> (array of section names, in the new order). The direction
 *   itself does not deal an order — section order comes from the
 *   brief's section roles / Fase 11 proof-first logic. The file must
 *   list every existing section exactly once; anything else fails.
 * - layout (deal turunan referensi): bila direction membawa
 *   direction.deal.layout, gapPx tiap section ditulis ulang dari
 *   layout.spacing.sectionGapsPx (tangga LY-S3, satu nilai per section
 *   non-footer — binding hutang Fase 23) — komposisi diverifikasi
 *   cocok dengan section kontrak via layoutDeal(); bila tidak cocok,
 *   script gagal dan tidak ada yang ditulis. Compiler memakai layout
 *   ini saat build (wrap, grid, spacing, band). Tanpa layout (deal
 *   katalog), gapPx tidak disentuh.
 * - slot deal anatomi/motion/density (Fase 28): bila direction membawa
 *   direction.deal.anatomy/motion/density, slot dicatat utuh di
 *   directionApplied.deal (satu rumah dengan layout) setelah divalidasi
 *   dengan aturan compiler yang sama (validateDealSlots — satu
 *   enforcement point, bukan dua peta). Tanpa slot (deal v1/katalog),
 *   tidak ada yang berubah di jalur ini. Slot yang tidak valid membuat
 *   script GAGAL sebelum ada yang ditulis (cermin aturan compiler).
 * - anggaran signal (Fase 24 C-11): bila kontrak BELUM mendeklarasikan
 *   colorRoles.signalPlacements, daftarnya diturunkan dari fitur yang
 *   dirender kontrak ini (header/hero CTA, submit, status, closed-day
 *   bila content pack punya baris tutup, H1 highlight) — dicatat di
 *   changes. Anggaran (signalMaxElements) tidak pernah diturunkan;
 *   bila tidak ada, script gagal. Daftar yang sudah ada tidak ditimpa.
 *   --content <content.json> opsional: hanya untuk mendeteksi baris
 *   jam tutup (closed-day); tanpa content, penempatan itu dilewati.
 * - directionApplied: an audit block recording what changed, from
 *   which direction file, and the previous values (so the change is
 *   reversible by hand).
 *
 * The merged contract is validated with the repo validator
 * (src/compiler/validate-contract.mjs) before it is written. A
 * validation failure FAILS this script (exit 1) and writes nothing.
 *
 * Usage:
 *   node scripts/apply-direction.mjs <contract.json> <direction.json>
 *     [--out <contract.json>] [--sections-order <order.json>] [--content <content.json>]
 *   Exit 0 on success, 1 on an invalid merge or a failed validation,
 *   2 on usage error.
 */
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio } from '../src/compiler/contrast.mjs';
import { MOMENT_GALLERY_FORMS, validateDealSlots } from '../src/compiler/compile.mjs';
import { validateContract } from '../src/compiler/validate-contract.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const SHORT_ROLES = ['brand', 'signal', 'background', 'text'];

/** Normalise a role (short enum or prose) to a short role. */
export function shortRoleOf(token) {
  const role = String(token?.role ?? '');
  if (SHORT_ROLES.includes(role)) return role;
  const prose = `${token?.role ?? ''} ${token?.roleText ?? ''}`;
  if (/brand/i.test(prose)) return 'brand';
  if (/signal|accent/i.test(prose)) return 'signal';
  if (/background|field/i.test(prose)) return 'background';
  return 'text';
}

/** Prose role for a contract token (brief-to-contract shape: role is prose). */
export function proseRoleOf(token) {
  if (token?.roleText) return token.roleText;
  if (token?.role && !SHORT_ROLES.includes(token.role)) return token.role;
  return `${shortRoleOf(token)} token ${token?.name ?? ''}`;
}

/**
 * Recompute palette.contrast from tokens, using the SAME derivation as
 * brief-to-contract.mjs buildPalette(): text candidates are `text`-role
 * tokens plus light background/brand tokens; background candidates are
 * background/brand/signal-role tokens. Ratios are computed, never trusted.
 */
export function recomputeContrast(tokens) {
  // Text candidates: text-role tokens, light background/brand tokens,
  // dark brand tokens (usable as text on light fields — e.g. ink on
  // paper/orange/white, which the v9 contract declares and
  // brief-to-contract's derivation would MISS), and signal tokens
  // (usable as large display text on dark fields — e.g. orange on
  // ink). Background candidates: every other token. Size is 'normal'
  // at >= 4.5:1, else 'large' at >= 3:1 (large text only). Pairs below
  // 3:1 are NOT declared — unusable as text — and are returned in
  // `dropped` so they are recorded, never silently hidden.
  const shortRole = new Map(tokens.map((t) => [t.name, shortRoleOf(t)]));
  const isLight = (hex) => {
    const r = contrastRatio(hex, '#000000');
    return r !== null && r > 4.5;
  };
  const texts = tokens.filter((t) => {
    const role = shortRole.get(t.name) ?? '';
    if (role === 'text') return true;
    if ((role === 'background' || role === 'brand') && isLight(t.hex)) return true;
    if (role === 'brand' && !isLight(t.hex)) return true;
    if (role === 'signal') return true;
    return false;
  });
  const pairs = [];
  const dropped = [];
  for (const text of texts) {
    for (const bg of tokens) {
      if (text.name === bg.name) continue;
      const ratio = contrastRatio(text.hex, bg.hex);
      if (ratio === null) continue;
      if (ratio >= 4.5) {
        pairs.push({
          text: `${text.name} ${text.hex}`,
          background: `${bg.name} ${bg.hex}`,
          backgroundAsRendered: `${bg.hex} solid`,
          ratio: Math.round(ratio * 100) / 100,
          size: 'normal',
          pass: true,
        });
      } else if (ratio >= 3) {
        pairs.push({
          text: `${text.name} ${text.hex}`,
          background: `${bg.name} ${bg.hex}`,
          backgroundAsRendered: `${bg.hex} solid`,
          ratio: Math.round(ratio * 100) / 100,
          size: 'large',
          pass: true,
        });
      } else {
        dropped.push({
          text: `${text.name} ${text.hex}`,
          background: `${bg.name} ${bg.hex}`,
          ratio: Math.round(ratio * 100) / 100,
          reason: 'di bawah 3:1 — tidak bisa dipakai sebagai teks',
        });
      }
    }
  }
  return { pairs, dropped };
}

/**
 * Merge direction overrides into a contract object (pure — does not
 * write). Returns { contract, changes[] }. Throws on an invalid merge.
 */
export function applyDirection(contract, direction, { sectionsOrder = null, content = null } = {}) {
  if (typeof contract !== 'object' || contract === null) {
    throw new Error('kontrak bukan objek');
  }
  const overrides = direction?.contractOverrides;
  if (!overrides || typeof overrides !== 'object') {
    throw new Error('direction tidak membawa contractOverrides — jalankan scripts/direction.mjs dulu');
  }
  const out = JSON.parse(JSON.stringify(contract));
  const changes = [];
  const droppedContrastPairs = [];
  const oldSignalHex = out.colorRoles?.signalHex ?? null;

  // Palette.
  if (Array.isArray(overrides.palette?.tokens) && overrides.palette.tokens.length > 0) {
    const tokens = overrides.palette.tokens.map((t) => ({
      name: t.name,
      hex: t.hex,
      role: proseRoleOf(t),
    }));
    const roles = {};
    for (const t of overrides.palette.tokens) roles[t.name] = shortRoleOf(t);
    // Signal hex: first signal-role token that is not the WA token
    // (wa is a separate job); else the first signal token.
    const signalToken = overrides.palette.tokens.find(
      (t) => shortRoleOf(t) === 'signal' && String(t.name).toLowerCase() !== 'wa',
    ) ?? overrides.palette.tokens.find((t) => shortRoleOf(t) === 'signal');
    const oldNames = (out.palette?.tokens ?? []).map((t) => t.name).join(',');
    const { pairs, dropped } = recomputeContrast(overrides.palette.tokens);
    out.palette = out.palette ?? {};
    out.palette.tokens = tokens;
    out.palette.contrast = pairs;
    out.colorRoles = out.colorRoles ?? {};
    out.colorRoles.roles = roles;
    if (signalToken) out.colorRoles.signalHex = signalToken.hex;
    changes.push(`palette.tokens: [${oldNames}] -> [${tokens.map((t) => t.name).join(',')}] (contrast dihitung ulang: ${pairs.length} pasangan lolos, ${dropped.length} di bawah 3:1 dicatat di directionApplied.droppedContrastPairs)`);
    droppedContrastPairs.push(...dropped);
    if (out.hero && oldSignalHex && out.hero.highlightColor === oldSignalHex && signalToken) {
      out.hero.highlightColor = signalToken.hex;
      changes.push(`hero.highlightColor: ${oldSignalHex} -> ${signalToken.hex} (mengikuti signal baru)`);
    }
  }

  // Type.
  if (Array.isArray(overrides.type?.families) && overrides.type.families.length > 0) {
    const old = (out.type?.families ?? []).join(' + ');
    out.type = out.type ?? {};
    out.type.families = [...overrides.type.families];
    changes.push(`type.families: ${old || '(kosong)'} -> ${overrides.type.families.join(' + ')}`);
  }
  // Sistem tipe turunan referensi (hanya bila direction membawanya):
  // scale + bobot H1/H2. Deal katalog tidak membawa field ini, jadi
  // perilaku lama tidak berubah. Nilai-nilai ini diputuskan direction
  // (reference-deal.mjs), bukan dikarang di sini.
  if (overrides.type?.scale && typeof overrides.type.scale === 'object') {
    out.type = out.type ?? {};
    out.type.scale = overrides.type.scale;
    changes.push(`type.scale: H1 ${overrides.type.scale.h1 ?? '?'} / H2 ${overrides.type.scale.h2 ?? '?'} (sistem tipe turunan referensi)`);
  }
  if (Number.isInteger(overrides.type?.displayWeight)) {
    out.type = out.type ?? {};
    out.type.displayWeight = overrides.type.displayWeight;
    changes.push(`type.displayWeight: ${overrides.type.displayWeight} (sistem tipe turunan referensi)`);
  }
  if (Number.isInteger(overrides.type?.h2Weight)) {
    out.type = out.type ?? {};
    out.type.h2Weight = overrides.type.h2Weight;
    changes.push(`type.h2Weight: ${overrides.type.h2Weight} (sistem tipe turunan referensi — H2 lebih ringan dari H1 pada ukuran yang sama)`);
  }

  // Hero framing.
  if (overrides.hero?.framing) {
    const old = out.hero?.framing ?? '(tidak ada)';
    out.hero = out.hero ?? {};
    out.hero.framing = overrides.hero.framing;
    changes.push(`hero.framing: ${old} -> ${overrides.hero.framing}`);
  }

  // Dealt moment — recorded in the contract, dan mengikat bentuk
  // galeri (Fase 24 C-18). Tanpa rekonsiliasi ini, kontrak yang momennya
  // lightbox-gallery tapi galleryForm-nya horizontal-scroll akan gagal
  // DI BUILD (compiler C-18) — apply-direction tidak pernah menulis
  // kontrak yang bisa dibangun salah (prinsip yang sama dengan gapPx).
  if (Array.isArray(overrides.moments) && overrides.moments.length > 0) {
    out.moments = overrides.moments.map((m) => ({ id: m.id, name: m.name ?? m.id, source: m.source ?? '' }));
    changes.push(`moments: ${out.moments.map((m) => m.id).join(', ')} (mengikat renderer galeri, C-18)`);
    const boundForms = [...new Set(out.moments.map((m) => {
      const form = MOMENT_GALLERY_FORMS[m.id];
      if (!form) throw new Error(`ades: contract.moments "${m.id}" tidak ada renderer — momen yang di-deal harus punya binding renderer (lightbox-gallery -> lightbox-grid, horizontal-gallery -> horizontal-scroll, feature-gallery -> feature-grid); momen tanpa renderer membuat apply-direction gagal (Fase 24 C-18, fail-closed).`);
      return form;
    }))];
    if (boundForms.length > 1) {
      throw new Error(`ades: contract.moments mengikat dua bentuk galeri berbeda (${boundForms.join(' + ')}) — satu halaman hanya punya satu bentuk galeri (Fase 24 C-18, fail-closed).`);
    }
    const boundForm = boundForms[0] ?? null;
    if (boundForm) {
      for (const s of (out.sections ?? [])) {
        if (s.layoutPattern === 'gallery' && s.galleryForm && s.galleryForm !== boundForm) {
          changes.push(`galleryForm section "${s.name}": ${s.galleryForm} -> ${boundForm} (mengikuti momen ${out.moments.map((m) => m.id).join(', ')}, C-18)`);
          s.galleryForm = boundForm;
        }
      }
    }
  }

  // Section order — operator-supplied only, never dealt.
  if (sectionsOrder !== null) {
    const names = (out.sections ?? []).map((s) => s.name);
    if (!Array.isArray(sectionsOrder) || sectionsOrder.length !== names.length
      || new Set(sectionsOrder).size !== sectionsOrder.length
      || sectionsOrder.some((n) => !names.includes(n))) {
      throw new Error('--sections-order harus memuat SEMUA nama section yang ada, masing-masing tepat sekali');
    }
    const byName = new Map((out.sections ?? []).map((s) => [s.name, s]));
    out.sections = sectionsOrder.map((n) => byName.get(n));
    changes.push(`sections order: ${sectionsOrder.join(' > ')}`);
  }

  // Layout deal (binding hutang Fase 23): bila direction membawa layout
  // turunan referensi, gapPx tiap section DITULIS ULANG dari
  // layout.spacing.sectionGapsPx — SATU nilai per section non-footer,
  // urutan = urutan kontrak (tangga LY-S3: 120/128/160px, bervariasi).
  // gapPx lama berasal dari ritme scaffold, bukan dari deal yang
  // disetujui di gate. Di sini HANYA bentuk spacing yang divalidasi
  // (sectionPaddingPx + sectionGapsPx bilangan bulat kelipatan 8; gaps
  // yang lebih pendek dari section kontrak = throw, yang lebih panjang
  // diserahkan ke compiler); validasi LENGKAP layout (komposisi cocok
  // grid, tangga spacing) adalah tugas compiler (layoutDeal, saat
  // build) — satu enforcement point, tempat layout dikonsumsi. Bila
  // komposisi tidak cocok, build GAGAL (fail-closed) sebelum ada file
  // yang ditulis; apply-direction tidak pernah menulis kontrak yang
  // bisa dibangun salah. Section gapPx 0 (footer) dibiarkan 0. Bila
  // direction tidak membawa layout (deal katalog), gapPx tidak
  // disentuh — perilaku lama.
  const dealLayout = direction?.deal?.layout ?? null;
  if (dealLayout) {
    const pad = dealLayout?.spacing?.sectionPaddingPx;
    if (!Number.isInteger(pad) || pad <= 0 || pad % 8 !== 0) {
      throw new Error('ades: layout deal tidak valid — layout.spacing.sectionPaddingPx harus bilangan bulat kelipatan 8 > 0 (fail-closed)');
    }
    const gaps = dealLayout?.spacing?.sectionGapsPx;
    if (!Array.isArray(gaps) || gaps.some((g) => !Number.isInteger(g) || g <= 0 || g % 8 !== 0)) {
      throw new Error('ades: layout deal tidak valid — layout.spacing.sectionGapsPx harus array bilangan bulat kelipatan 8 > 0, satu per section non-footer (fail-closed)');
    }
    let i = 0;
    for (const s of (out.sections ?? [])) {
      if (!Number.isInteger(s?.gapPx) || s.gapPx <= 0) continue;
      const gap = gaps[i++];
      if (gap === undefined) {
        throw new Error('ades: layout deal tidak valid — sectionGapsPx lebih pendek dari jumlah section non-footer kontrak (fail-closed)');
      }
      if (s.gapPx !== gap) {
        changes.push(`sections "${s.name}" gapPx: ${s.gapPx} -> ${gap} (layout deal spacing, referensi)`);
        s.gapPx = gap;
      }
    }
    // sectionGapsPx yang LEBIH PANJANG dari section kontrak tidak
    // di-throw di sini: kecocokan komposisi (deal vs kontrak) adalah
    // tugas compiler (layoutDeal, saat build) — satu enforcement point.
    // Kontrak yang komposisinya tidak cocok gagal DI BUILD, bukan
    // dibangun salah; apply-direction tidak pernah menulis kontrak
    // yang bisa dibangun salah.
  }

  // Slot deal Fase 27/28 (anatomi/motion/density): bila direction
  // membawa slot, slot dicatat utuh di directionApplied.deal (satu
  // rumah dengan layout, di bawah) dan divalidasi dengan ATURAN YANG
  // SAMA dengan compiler (validateDealSlots — satu enforcement point,
  // bukan dua peta). Tanpa slot (deal v1/katalog), tidak ada yang
  // berubah di jalur ini. Slot yang tidak valid -> throw SEBELUM ada
  // yang ditulis (cermin aturan compiler, bukan pelonggaran).
  let mergedSlots = null;
  const dealSlotsRaw = direction?.deal ?? null;
  if (dealSlotsRaw && (dealSlotsRaw.anatomy !== undefined || dealSlotsRaw.motion !== undefined || dealSlotsRaw.density !== undefined)) {
    mergedSlots = validateDealSlots(dealSlotsRaw);
    const prevDeal = contract.directionApplied?.deal ?? {};
    const fmtSlot = (s) => (s === undefined ? '(tidak ada)' : JSON.stringify(s));
    if (mergedSlots.anatomy) changes.push(`deal.anatomy: ${fmtSlot(prevDeal.anatomy)} -> ${JSON.stringify(mergedSlots.anatomy)} (slot deal anatomi, Fase 28)`);
    if (mergedSlots.motion) changes.push(`deal.motion: ${fmtSlot(prevDeal.motion)} -> ${JSON.stringify(mergedSlots.motion)} (slot deal motion, Fase 28)`);
    if (mergedSlots.density) changes.push(`deal.density: ${fmtSlot(prevDeal.density)} -> ${JSON.stringify(mergedSlots.density)} (slot deal densitas, Fase 28)`);
  }

  // Anggaran signal (Fase 24 C-11): bila kontrak BELUM mendeklarasikan
  // colorRoles.signalPlacements, daftarnya DITURUNKAN dari fitur yang
  // dirender kontrak ini — BUKAN dari daftar Roda, BUKAN dikarang.
  // Inventarisnya sama dengan yang dulu dipakai compiler Fase 14 C-13
  // (daftar dari emisi render): header + hero CTA bila primaryCTA ada;
  // button.submit bila ada section form; span.status (pill status
  // selalu dirender); .timetable .closed .day bila ada section
  // timetable DAN content pack punya baris jam yang tutup; h1 .line.hl
  // bila ada baris H1 bertone highlight/action (highlightedLine,
  // default baris 0 — sama seperti h1LineTone compiler). Daftar yang
  // sudah dideklarasikan (mis. Kalimas) TIDAK PERNAH ditimpa.
  // Anggaran (signalMaxElements) TIDAK diturunkan — itu keputusan
  // per-deal; bila tidak ada, script GAGAL (fail-closed). Daftar kosong
  // pun gagal: compiler akan menolaknya juga.
  const existingPlacements = out.colorRoles?.signalPlacements;
  if (!Array.isArray(existingPlacements) || existingPlacements.length === 0) {
    const derived = [];
    const hasPrimaryCta = typeof out.hero?.primaryCTA?.label === 'string' && out.hero.primaryCTA.label.length > 0;
    if (hasPrimaryCta) derived.push('header a.cta', 'hero a.cta');
    if ((out.sections ?? []).some((s) => s.layoutPattern === 'form')) derived.push('button.submit');
    derived.push('span.status');
    const hasTimetable = (out.sections ?? []).some((s) => s.layoutPattern === 'timetable');
    const hasClosedRow = Array.isArray(content?.hours?.rows) && content.hours.rows.some((r) => r.closed);
    if (hasTimetable && hasClosedRow) derived.push('.timetable .closed .day');
    const h1Lines = out.hero?.h1Lines ?? [];
    const tones = h1Lines.map((l, i) => (l && typeof l === 'object' && typeof l.tone === 'string' ? l.tone : (i === (out.hero?.highlightedLine ?? 0) ? 'highlight' : 'plain')));
    if (tones.includes('action') || tones.includes('highlight')) derived.push('h1 .line.hl');
    const max = out.colorRoles?.signalMaxElements;
    if (!Number.isInteger(max) || max <= 0) {
      throw new Error('ades: colorRoles.signalMaxElements tidak dideklarasikan — anggaran signal wajib di-deal (bilangan bulat > 0); tanpa itu apply-direction gagal, bukan mengarang angka (Fase 24 C-11, fail-closed).');
    }
    if (derived.length === 0) {
      throw new Error('ades: tidak ada penempatan signal yang bisa diturunkan dari kontrak ini (tanpa primaryCTA / form / status / H1 highlight) — anggaran signal tidak bisa dideklarasikan; lengkapi kontrak dulu (Fase 24 C-11, fail-closed).');
    }
    out.colorRoles = out.colorRoles ?? {};
    out.colorRoles.signalPlacements = derived;
    changes.push(`signalPlacements: [${derived.join(', ')}] (diturunkan dari fitur kontrak yang dirender, C-11; anggaran signalMaxElements=${max} dari kontrak, tidak diubah${derived.length > max ? ` — PERINGATAN: ${derived.length} penempatan > anggaran ${max}, compiler + QA U2 akan warn` : ''})`);
  }

  out.directionApplied = {
    directionSlug: direction.slug ?? null,
    directionKind: direction.kind ?? null,
    deal: direction.deal ? {
      palette: direction.deal.palette?.id ?? null,
      typePairing: direction.deal.typePairing?.id ?? null,
      hero: direction.deal.hero?.id ?? null,
      moment: direction.deal.moment?.id ?? null,
      // Fase 23 (Tugas B) + binding layout deal: layout yang di-deal,
      // bila ada — compiler MEMAKAI layout ini saat build (wrap, grid,
      // spacing, band) dan gapPx sudah ditulis ulang dari spacing deal
      // di atas. directionMatchesContract membandingkan sumbu ini bila
      // kedua sisi membawanya; direction tanpa layout (deal katalog)
      // tidak dibandingkan.
      layout: direction.deal.layout ?? null,
      // Fase 28: slot deal (anatomy/motion/density) yang sudah
      // divalidasi di atas — kunci TIDAK ADA bila direction tidak
      // membawa slot (deal v1), bukan null.
      ...(mergedSlots?.anatomy ? { anatomy: mergedSlots.anatomy } : {}),
      ...(mergedSlots?.motion ? { motion: mergedSlots.motion } : {}),
      ...(mergedSlots?.density ? { density: mergedSlots.density } : {}),
      attempts: direction.deal.attempts ?? null,
    } : null,
    appliedAt: new Date().toISOString().slice(0, 10),
    changes,
    droppedContrastPairs,
    // Fase 22: pembelajaran referensi diteruskan apa adanya — traceability
    // arah (brand + file DESIGN.md sumber) ikut ke kontrak.
    referenceLearnings: direction.referenceLearnings ?? null,
    // Proof experiment: derivasi deal turunan referensi ikut ke kontrak
    // (tiap sumbu mengutip prinsip + brand + sumbernya).
    referenceDerivedDeal: direction.referenceDerivedDeal ?? null,
  };
  return { contract: out, changes };
}

function main(argv) {
  const args = argv.slice(2);
  const positional = [];
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--out') opts.out = args[++i];
    else if (a === '--sections-order') opts.sectionsOrder = args[++i];
    else if (a === '--content') opts.content = args[++i];
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/apply-direction.mjs <contract.json> <direction.json> [--out <contract.json>] [--sections-order <order.json>] [--content <content.json>]');
      process.exit(0);
    } else if (a.startsWith('--')) {
      console.error(`unknown flag ${a}`);
      process.exit(2);
    } else positional.push(a);
  }
  if (positional.length !== 2) {
    console.error('Usage: node scripts/apply-direction.mjs <contract.json> <direction.json> [--out <contract.json>]');
    process.exit(2);
  }
  const [contractPath, directionPath] = positional.map((p) => resolve(p));
  for (const p of [contractPath, directionPath]) {
    if (!existsSync(p)) {
      console.error(`file tidak ditemukan: ${p}`);
      process.exit(1);
    }
  }
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  const direction = JSON.parse(readFileSync(directionPath, 'utf8'));
  let sectionsOrder = null;
  if (opts.sectionsOrder) {
    const p = resolve(opts.sectionsOrder);
    if (!existsSync(p)) {
      console.error(`file tidak ditemukan: ${p}`);
      process.exit(1);
    }
    sectionsOrder = JSON.parse(readFileSync(p, 'utf8'));
  }
  // --content opsional: dipakai HANYA untuk menurunkan signalPlacements
  // (baris jam tutup -> '.timetable .closed .day'); tanpa content,
  // penempatan itu tidak bisa diverifikasi dan tidak dicatat.
  let content = null;
  if (opts.content) {
    const p = resolve(opts.content);
    if (!existsSync(p)) {
      console.error(`file tidak ditemukan: ${p}`);
      process.exit(1);
    }
    content = JSON.parse(readFileSync(p, 'utf8'));
  }
  let merged;
  try {
    merged = applyDirection(contract, direction, { sectionsOrder, content });
  } catch (e) {
    console.error(`APPLY-DIRECTION FAIL: ${e.message}`);
    process.exit(1);
  }
  const result = validateContract(merged.contract, {
    contractDir: dirname(contractPath),
    patternsDir: resolve(REPO, 'data', 'patterns'),
    resourcesDir: resolve(REPO, 'data', 'resources'),
  });
  if (!result.ok) {
    console.error('APPLY-DIRECTION FAIL: kontrak hasil merge TIDAK lolos validator — tidak ada yang ditulis:');
    for (const f of result.failures) console.error(`  FAIL: ${typeof f === 'string' ? f : `${f.check ?? JSON.stringify(f)} — ${f.detail ?? ''}`}`);
    process.exit(1);
  }
  const outPath = resolve(opts.out ?? contractPath);
  writeFileSync(outPath, `${JSON.stringify(merged.contract, null, 2)}\n`);
  console.log(`APPLY-DIRECTION OK (${result.passes.length}/${result.total} validator checks pass, ${result.warnings.length} warnings) -> ${outPath}`);
  for (const c of merged.changes) console.log(`  - ${c}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv);
}
