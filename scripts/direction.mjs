#!/usr/bin/env node
/**
 * direction.mjs — ADES-Muse Fase 15 Bagian C, tahap D1 (arah desain).
 *
 * taste-skill (Leonxlnx/taste-skill, MIT, v2.5.1, komit 952435f6) as the
 * direction stage + frontend-design (Anthropic, Apache-2.0, komit c82f95bc)
 * as the anti-default veto wired into the SAME stage (user decision
 * 12 Des 2026 ~16:45).
 *
 * What this stage does — and what it is NOT:
 * - It DEALS the direction (taste-skill: "Deal, never choose by taste"):
 *   palette + type pairing + hero framing + dealt moment are drawn from
 *   data/direction-catalogs.json with a SEEDED PRNG, checked against
 *   data/direction-history.json so the tuple (palette, hero, moment)
 *   differs from every earlier page of the same kind ("pages differ").
 *   First deal stands; re-deal only on a history clash.
 * - It WRITES the two-pass plan (frontend-design): token system (4–6
 *   named hex), typefaces + roles, layout concept in one sentence +
 *   ASCII wireframe, alignment, uniqueness principle, and the
 *   uniqueness review ("would a similar prompt arrive here?") with the
 *   changes made — BEFORE any code is written.
 * - Its output is a CONTRACT INPUT, not a report: contractOverrides
 *   (palette / type / hero / moments) is applied to a draft contract
 *   by scripts/apply-direction.mjs. A direction that cannot change the
 *   contract has failed this stage.
 * - It does NOT judge taste. A deal can still be ugly — taste-skill has
 *   no quality gradient ("lolos gate ≠ bagus"). The stranger test and
 *   the user's verdict remain the quality judges.
 *
 * Brief wins (both repos agree, and the D1 duel proved the tension):
 * - frontend-design: "Where the brief pins down a visual direction,
 *   follow it exactly — the brief's own words always win."
 * - A brief/contract that pins a palette, hero, or type pairing does
 *   NOT get that axis re-dealt: the axis is recorded pinnedByBrief and
 *   the deal runs on the free axes only. The veto scan
 *   (scripts/qa-anti-default.mjs) still diagnoses a pinned axis — it
 *   just cannot fail it (warn, pinnedByBrief).
 * - taste-skill's "take the first deal" vs a brief that pins tokens:
 *   ADES decision (recorded here, not in either repo) — a pinned token
 *   is NOT a "clash" that allows a re-deal. The deal is skipped for
 *   that axis. This resolves duel D1 §2.2.7 explicitly.
 *
 * Catalog content is ADES's own seed (data/direction-catalogs.json):
 * every entry is sourced from a contract/brief/pattern already in this
 * repo. The MECHANISM is taste-skill's; the CONTENT is not a copy of
 * taste-skill's palettes.json/type.json (audit: ANTRE — adapt, don't
 * copy verbatim).
 *
 * Usage:
 *   node scripts/direction.mjs <brief.json|visual-contract.json>
 *     [--history data/direction-history.json]
 *     [--catalogs data/direction-catalogs.json]
 *     [--out <dir>] [--record] [--kind <kind>] [--seed <n>]
 *     [--pin-palette <id>] [--pin-hero <id>] [--pin-type <id>] [--pin-moment <id>]
 *   Writes <out>/<slug>-direction.json. Exit 0 on a deal, 1 when no
 *   deal is possible (catalog exhausted for this kind) or the input is
 *   invalid, 2 on usage error.
 *   --record appends the deal to the history file (one entry per build).
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectReferences, principlesFor, conflictsFor, postureFor } from './reference-learnings.mjs';
import { deriveDeal, REFERENCE_DEAL_VERSION } from './reference-deal.mjs';

// Fase 22: pembelajaran referensi (VoltAgent/awesome-design-md, 134 brand)
// menentukan ARAH (guardrail + postur) dari brief — BUKAN verdict user
// ("gelas kosong", putusan user 13 Des 2026) dan BUKAN default Roda Pagi.
// Yang di-deal (palet/pairing/hero/momen) TIDAK berubah: reference
// learnings hanya menambah plan.referencePosture + plan.avoid + record
// referenceLearnings yang bisa dilacak ke brand + file DESIGN.md.
// Bila data/reference-learnings/ tidak ada, direction tetap jalan tanpa
// referenceLearnings (backward-compatible) — tidak ada fallback karangan.

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

export const DIRECTION_VERSION = 1;
export const MAX_DEAL_ATTEMPTS = 50;

/** cyrb53 string hash → 32-bit seed. Deterministic per input. */
export function hashSeed(str) {
  let h1 = 0xdeadbeef ^ 0, h2 = 0x41c6ce57 ^ 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0);
}

/** mulberry32 PRNG — small, deterministic, no dependencies. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Map a free-text business kind ("Jasa pembuatan landing page",
 * "Bengkel Sepeda", "Barbershop") to a taste-skill kind
 * (software/gaming/tech/product/service/place) via the catalog's
 * keyword table. First kind in catalog order whose keyword matches
 * wins. Returns { kind, matchedKeyword } or { kind: 'service',
 * matchedKeyword: null } (default service, recorded as such).
 */
export function mapKind(kindText, catalogs) {
  const text = String(kindText ?? '').toLowerCase();
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const kind of catalogs.kinds ?? []) {
    for (const kw of catalogs.kindKeywords?.[kind] ?? []) {
      if (!kw) continue;
      // Whole-word match: "ai" must not match "selesai", "toko" must
      // not match "toko online" handled by the product keyword first
      // (catalog kind order decides).
      const re = new RegExp(`\\b${escapeRe(kw.toLowerCase())}\\b`, 'i');
      if (re.test(text)) {
        return { kind, matchedKeyword: kw };
      }
    }
  }
  return { kind: 'service', matchedKeyword: null };
}

function slugify(s) {
  return String(s ?? 'site')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'site';
}

// One-sentence layout concept + ASCII wireframe per hero framing.
// These are plan templates of THIS script (not repo rules): they turn
// a dealt hero id into the frontend-design pass-1 "layout concept in
// one sentence + ASCII wireframe". A hero id with no template gets the
// generic concept and an explicit note — never a silently invented one.
const HERO_PLANS = {
  'demo-led': {
    concept: 'Hero membuka dengan produk yang live — demo yang bisa di-scroll — di bawah satu H1 yang tenang.',
    wireframe: [
      '+----------------------------+',
      '| H1 (satu baris, tenang)    |',
      '| +------------------------+ |',
      '| | live demo frame        | |',
      '| +------------------------+ |',
      '| [CTA primer]               |',
      '+----------------------------+',
    ].join('\n'),
  },
  'editorial-asymmetric': {
    concept: 'Hero editorial asimetris: satu kolom tipe besar, satu kolom foto, tanpa simetri kartu.',
    wireframe: [
      '+----------------------------+',
      '| H1 besar     | foto        |',
      '| sub pendek   |             |',
      '| [CTA]        |             |',
      '+----------------------------+',
    ].join('\n'),
  },
  'monument-wordmark': {
    concept: 'Hero monumen: satu wordmark raksasa sebagai satu-satunya elemen berani, sisanya tenang.',
    wireframe: [
      '+----------------------------+',
      '|  W O R D M A R K           |',
      '|  (raksasa, satu baris)     |',
      '|  sub satu kalimat          |',
      '+----------------------------+',
    ].join('\n'),
  },
  'full-bleed-photo': {
    concept: 'Hero foto full-bleed: satu foto manusia/produk memenuhi layar, teks menempel di atasnya.',
    wireframe: [
      '+----------------------------+',
      '|                            |',
      '|   FOTO FULL-BLEED          |',
      '|   H1 menempel di foto      |',
      '|                            |',
      '+----------------------------+',
    ].join('\n'),
  },
  'evidence-strip': {
    concept: 'Hero strip bukti: H1 pendek di atas, strip angka yang bisa dicek tepat di bawahnya.',
    wireframe: [
      '+----------------------------+',
      '| H1 pendek                  |',
      '| angka | angka | angka      |',
      '| [CTA primer]               |',
      '+----------------------------+',
    ].join('\n'),
  },
  'photo-human-moment': {
    concept: 'Hero momen manusia: satu foto momen nyata memimpin, tanpa tumpukan kartu di bawahnya.',
    wireframe: [
      '+----------------------------+',
      '| [ foto momen manusia ]     |',
      '| H1 di bawah foto           |',
      '| [CTA primer]               |',
      '+----------------------------+',
    ].join('\n'),
  },
  'promise-h1': {
    concept: 'Hero janji: H1 adalah janji yang bisa dipegang (angka/harga/waktu), tanpa hiasan lain.',
    wireframe: [
      '+----------------------------+',
      '| H1 = janji + angka         |',
      '| sub satu baris             |',
      '| [CTA primer]               |',
      '+----------------------------+',
    ].join('\n'),
  },
  'price-strip-three': {
    concept: 'Hero strip harga tiga: H1 pendek, tiga harga berdampingan, satu CTA.',
    wireframe: [
      '+----------------------------+',
      '| H1 pendek                  |',
      '| harga | harga | harga      |',
      '| [CTA primer]               |',
      '+----------------------------+',
    ].join('\n'),
  },
};

const GENERIC_PLAN = {
  concept: 'Hero memakai framing yang di-deal; konsep satu kalimat belum ditulis untuk framing ini — tulis sebelum build.',
  wireframe: [
    '+----------------------------+',
    '| H1                         |',
    '| [ hero sesuai framing ]    |',
    '| [CTA primer]               |',
    '+----------------------------+',
  ].join('\n'),
};

/**
 * The uniqueness review (frontend-design pass-1 review, mechanised):
 * would a similar prompt arrive at this dealt plan? Answered from the
 * veto signals in data/anti-default-veto.json that fire on the dealt
 * palette/hero — not from a feeling. A fired cluster means YES (the
 * plan reads like the generic default) and names the compensation:
 * redeem uniqueness elsewhere (layout, the one bold element), because
 * the palette itself cannot be changed when the brief pins it.
 */
export function uniquenessReview(dealt, veto) {
  const fired = [];
  const hexes = Object.fromEntries(
    (dealt.palette.tokens ?? []).map((t) => [t.name, t.hex]),
  );
  const brandHex = hexes.ink ?? hexes.bg ?? null;
  // Signal token: short role "signal" (brief.json) OR prose role/roleText
  // containing "signal"/"accent" (visual-contract.json) OR a token named
  // orange/amber/signal/wa. Contract tokens carry prose roles, so a
  // role === 'signal' test alone would silently find nothing (found live
  // 12 Des: V2 did not fire on the v9 palette for exactly this reason).
  const tokens = dealt.palette.tokens ?? [];
  const signalToken = tokens.find((t) => t.role === 'signal')
    ?? tokens.find((t) => /signal|accent/i.test(`${t.role ?? ''} ${t.roleText ?? ''}`))
    ?? tokens.find((t) => ['orange', 'amber', 'signal', 'wa'].includes(String(t.name).toLowerCase()));
  // V1: field near #F4F1EA + terracotta accent near #D97757.
  const fieldHex = hexes.paper ?? hexes.bg ?? null;
  const delta = (a, b) => {
    if (!a || !b) return Infinity;
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const [r1, g1, b1] = p(a); const [r2, g2, b2] = p(b);
    return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
  };
  if (fieldHex && delta(fieldHex, '#F4F1EA') <= 12) {
    fired.push({ cluster: 'V1', signal: 'fieldHexNear', detail: `field ${fieldHex} dalam jarak ${delta(fieldHex, '#F4F1EA')} dari krem default #F4F1EA` });
  }
  if (signalToken && delta(signalToken.hex, '#D97757') <= 24) {
    fired.push({ cluster: 'V1', signal: 'accentHexNear', detail: `aksen ${signalToken.hex} dalam jarak ${delta(signalToken.hex, '#D97757')} dari terakota default #D97757` });
  }
  // V2: near-black field + one vermilion/acid accent.
  const lum = (hex) => {
    if (!hex) return null;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const hsl = (hex) => {
    if (!hex) return null;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0 };
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
    return { h, s };
  };
  const brandLum = lum(brandHex);
  const sigHsl = signalToken ? hsl(signalToken.hex) : null;
  const vermilion = sigHsl && sigHsl.s >= 0.7 && sigHsl.h >= 5 && sigHsl.h <= 35;
  const acid = sigHsl && sigHsl.s >= 0.7 && sigHsl.h >= 70 && sigHsl.h <= 160;
  if (brandLum !== null && brandLum <= 0.03 && (vermilion || acid)) {
    fired.push({ cluster: 'V2', signal: 'nearBlackPlusOneAccent', detail: `brand ${brandHex} (luminansi ${brandLum.toFixed(4)}) + aksen ${signalToken.hex} (${vermilion ? 'vermilion' : 'acid'})` });
  }
  // Fase 18 (Pekerja C): parameter `veto` TIDAK LAGI dibuang. Bila data
  // veto (data/anti-default-veto.json) diberikan, SEMUA klaster V1–V8
  // dievaluasi sebatas yang bisa diputuskan saat deal — dan klaster yang
  // baru bisa diputuskan dari build (V3/V4/V5/V6) dicatat eksplisit
  // `not_verified` (diputuskan pasca-build oleh qa-anti-default.mjs),
  // bukan diam-diam dianggap lolos. Bila veto tidak diberikan (null —
  // pemakaian lama / test), perilaku lama dipertahankan: hanya V1/V2
  // inline yang dievaluasi, sisanya tercatat not_verified.
  const serifDisplays = new Set(['Fraunces', 'Georgia', 'Times New Roman', 'Playfair Display', 'Libre Caslon', 'Cormorant Garamond']);
  const displayFamily = dealt.typePairing?.display ?? null;
  if (displayFamily && serifDisplays.has(displayFamily)) {
    fired.push({ cluster: 'V1', signal: 'serifDisplay', detail: `display memakai serif kontras tinggi (${displayFamily})` });
  }
  const vetoClusters = [];
  const pushVetoCluster = (id, status, detail, signals = []) => {
    vetoClusters.push({ cluster: id, status, detail, signals });
  };
  if (veto && Array.isArray(veto.clusters)) {
    const firedIds = new Set(fired.map((f) => f.cluster));
    // V1: fail bila field + aksen keduanya kena; warn bila satu kena.
    const v1Signals = fired.filter((f) => f.cluster === 'V1').map((f) => f.signal);
    pushVetoCluster('V1',
      v1Signals.includes('fieldHexNear') && v1Signals.includes('accentHexNear') ? 'fail'
        : v1Signals.length ? 'warn' : 'pass',
      v1Signals.length ? `sinyal V1 kena: ${v1Signals.join(', ')}` : 'tidak ada sinyal V1 pada palet/tipe yang di-deal',
      v1Signals);
    // V2: fail bila kedua sinyal kena; satu sinyal = warn (diagnosis).
    const v2Signals = fired.filter((f) => f.cluster === 'V2').map((f) => f.signal);
    pushVetoCluster('V2',
      v2Signals.length >= 2 ? 'fail' : v2Signals.length ? 'warn' : 'pass',
      v2Signals.length ? `sinyal V2 kena: ${v2Signals.join(', ')}` : 'tidak ada sinyal V2 pada palet yang di-deal',
      v2Signals);
    // V3–V6: butuh CSS/HTML build — tidak bisa diputuskan saat deal.
    for (const id of ['V3', 'V4', 'V5', 'V6']) {
      pushVetoCluster(id, 'not_verified',
        `sinyal ${id} baru terbaca dari build (CSS/HTML) — diputuskan pasca-build oleh qa-anti-default.mjs, bukan di-deal`,
        []);
    }
    // V7: deal hanya membawa SATU elemen berani (dealt moment) — lolos
    // by construction; boldness di luar momen adalah keputusan build.
    pushVetoCluster('V7', 'pass', 'deal membawa tepat satu elemen berani (dealt moment); boldness di luar momen diputus pasca-build', ['singleBoldElement']);
    // V8: revealCount hanya bisa dibaca bila input membawa motion.
    const revealCount = dealt.inputMotion?.revealCount ?? null;
    if (revealCount === null) {
      pushVetoCluster('V8', 'not_verified', 'revealCount tidak dideklarasikan di input deal — diputuskan pasca-build oleh qa-anti-default.mjs', []);
    } else {
      pushVetoCluster('V8', revealCount > 1 ? 'fail' : 'pass',
        `revealCount ${revealCount} (maks 1)`, ['revealCount']);
      if (revealCount > 1) fired.push({ cluster: 'V8', signal: 'revealCount', detail: `revealCount ${revealCount} > 1` });
    }
  } else {
    for (const id of ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8']) {
      const sigs = fired.filter((f) => f.cluster === id).map((f) => f.signal);
      pushVetoCluster(id, sigs.length ? 'warn' : 'not_verified',
        sigs.length ? `sinyal ${id} kena: ${sigs.join(', ')} (data veto tidak diberikan — evaluasi penuh butuh data/anti-default-veto.json)`
          : `data veto tidak diberikan — ${id} belum dievaluasi penuh saat deal`,
        sigs);
    }
    // V7 tanpa data veto: satu momen = satu elemen berani (pass).
    const v7 = vetoClusters.find((c) => c.cluster === 'V7');
    if (v7) { v7.status = 'pass'; v7.detail = 'deal membawa tepat satu elemen berani (dealt moment)'; v7.signals = ['singleBoldElement']; }
  }
  const similarPromptWouldArriveHere = fired.length > 0;
  return {
    similarPromptWouldArriveHere,
    firedClusters: fired,
    vetoClusters,
    changes: similarPromptWouldArriveHere
      ? [
          'Palet yang di-deal masuk klaster default — keunikan WAJIB ditebus di luar palet: layout dari framing hero yang di-deal, dan satu elemen berani (dealt moment), bukan dengan mengganti palet bila brief mematoknya.',
          'Jangan tambah satu pun perangkat template-chrome (strip all-caps, meta string A · B · C, numeral kepala section, kartu identik) — tiap tambahan menguatkan bacaan default.',
        ]
      : [
          'Tidak ada klaster anti-default yang menyala pada palet yang di-deal — rencana ini tidak terbaca seperti output default untuk prompt serupa pada sumbu palet.',
        ],
    why: similarPromptWouldArriveHere
      ? 'Klaster anti-default menyala pada palet yang di-deal; rencana direvisi dengan kompensasi di atas sebelum build.'
      : 'Tidak ada sinyal default pada palet; framing hero + momen yang di-deal adalah pembeda utamanya.',
  };
}

/**
 * Deal one direction. Pure except for reading the catalog/history
 * objects passed in. Returns the direction record (without writing).
 */
export function dealDirection({ input, catalogs, history, opts = {} }) {
  const isContract = typeof input?.schemaVersion === 'number';
  const business = isContract
    ? { name: input.project ?? 'site', kind: '' }
    : (input.business ?? {});
  // Kind source: brief.json -> business.kind (structured). Contract ->
  // FIRST CLAUSE of the prose brief ("Jasa pembuatan landing page, ..."),
  // never the whole prose: the body mentions the product/demo ("produk
  // asli") and would mis-map a service to "product" (found live 12 Des).
  const kindText = isContract
    ? String(input.brief ?? '').split(/[,.—–]/)[0]
    : (business.kind ?? '');
  const slug = opts.slug
    ?? (opts.inputPath ? slugify(basename(dirname(opts.inputPath))) : null)
    ?? slugify(business.shortName ?? business.name ?? 'site');
  const kindResult = opts.kind
    ? { kind: opts.kind, matchedKeyword: null }
    : mapKind(kindText, catalogs);
  const kind = kindResult.kind;
  const kindSource = opts.kind
    ? '--kind flag'
    : (kindResult.matchedKeyword
      ? `keyword "${kindResult.matchedKeyword}" dari "${kindText}"`
      : `default service ("${kindText}" tidak cocok keyword apa pun)`);

  // Fase 22 — reference learnings: arah (guardrail + postur) dari brand
  // yang cocok dengan brief. Deterministik, murni fungsi kind + kindText +
  // indeks. TIDAK mengubah deal (tuple palet/hero/momen) dan TIDAK
  // memakai verdict user. Bila indeks tidak diteruskan (opts), record
  // null dan direction tetap valid — tidak ada fallback karangan.
  let referenceLearnings = null;
  if (opts.referenceIndex) {
    const selected = selectReferences({ kind, kindText, index: opts.referenceIndex });
    const principles = principlesFor(selected);
    const conflicts = conflictsFor(selected, opts.referenceContradictions ?? []);
    const posture = postureFor(selected, principles);
    referenceLearnings = {
      version: 1,
      source: opts.referenceIndex.source ?? null,
      selected,
      principles,
      conflicts,
      posture,
      tradeDressNotes: selected.flatMap((s) => (s.tradeDressRisk ?? []).map((n) => ({ brand: s.brand, source: s.source, note: n }))),
    };
  }

  // Pinned axes: the brief/contract pins them, so they are NOT dealt.
  const pinned = { palette: null, type: null, hero: null, moment: null };
  const pinnedBy = {};
  const briefPalette = isContract
    ? (input.palette?.tokens ?? [])
    : (input.palette?.tokens ?? []);
  if (briefPalette.length > 0) {
    pinned.palette = { id: `pinned:${slug}`, name: `Palet dari ${isContract ? 'kontrak' : 'brief'} ${slug}`, tokens: briefPalette, source: isContract ? 'visual-contract.json (pinned)' : 'brief.json (pinned)' };
    pinnedBy.palette = isContract ? 'contract' : 'brief';
  }
  if (opts.pinPalette) {
    const found = (catalogs.palettes ?? []).find((p) => p.id === opts.pinPalette);
    if (!found) throw new Error(`--pin-palette ${opts.pinPalette} tidak ada di katalog`);
    pinned.palette = found; pinnedBy.palette = '--pin-palette flag';
  }
  const briefType = isContract
    ? (input.type?.families ?? [])
    : [];
  if (briefType.length > 0) {
    pinned.type = { id: `pinned:${slug}`, display: briefType[0], text: briefType[1] ?? briefType[0], source: 'visual-contract.json (pinned)' };
    pinnedBy.type = 'contract';
  }
  if (opts.pinType) {
    const found = (catalogs.typePairings ?? []).find((p) => p.id === opts.pinType);
    if (!found) throw new Error(`--pin-type ${opts.pinType} tidak ada di katalog`);
    pinned.type = found; pinnedBy.type = '--pin-type flag';
  }
  if (isContract && input.hero?.framing) {
    pinned.hero = { id: input.hero.framing, name: input.hero.framing, source: 'visual-contract.json (pinned)' };
    pinnedBy.hero = 'contract';
  }
  if (opts.pinHero) {
    const found = (catalogs.heroes ?? []).find((h) => h.id === opts.pinHero);
    if (!found) throw new Error(`--pin-hero ${opts.pinHero} tidak ada di katalog`);
    pinned.hero = found; pinnedBy.hero = '--pin-hero flag';
  }
  if (opts.pinMoment) {
    const found = (catalogs.moments ?? []).find((m) => m.id === opts.pinMoment);
    if (!found) throw new Error(`--pin-moment ${opts.pinMoment} tidak ada di katalog`);
    pinned.moment = found; pinnedBy.moment = '--pin-moment flag';
  }

  const entries = history?.entries ?? [];
  const sameKind = entries.filter((e) => e.kind === kind);
  // Tuple identity: a palette pinned from a brief/contract is the SAME
  // palette as the catalog entry whose tokens it matches exactly — so
  // the history check compares catalog ids, not "pinned:<slug>".
  // Otherwise a pinned palette would never clash with history and the
  // "pages differ" check would be vacuous on that axis.
  const paletteIdForTuple = (pal) => {
    const sig = (toks) => (toks ?? []).map((t) => `${t.name}=${String(t.hex).toUpperCase()}`).sort().join(';');
    const target = sig(pal.tokens);
    const match = (catalogs.palettes ?? []).find((p) => sig(p.tokens) === target);
    return match ? match.id : pal.id;
  };
  const tupleOf = (d) => `${paletteIdForTuple(d.palette)}|${d.hero.id}|${d.moment.id}`;
  const usedTuples = new Set(sameKind.map((e) => `${e.palette}|${e.hero}|${e.moment}`));

  const palettesForKind = (catalogs.palettes ?? []).filter(
    (p) => (p.trades ?? []).includes(kind),
  );
  const palettePool = palettesForKind.length > 0 ? palettesForKind : (catalogs.palettes ?? []);
  let palettePoolNote = palettesForKind.length > 0
    ? `palet difilter trade "${kind}" (${palettesForKind.length} entri)`
    : `tidak ada palet ber-trade "${kind}" — deal dari seluruh katalog (${(catalogs.palettes ?? []).length} entri)`;

  // Proof experiment (13 Des 2026): deal DITURUNKAN dari referensi bila
  // brief memintanya (brief.direction.deriveFromReferences === true).
  // Opt-in eksplisit per brief — perilaku default (deal katalog dengan
  // PRNG ber-seed) TIDAK berubah untuk run lain. deriveDeal THROW bila
  // bukti kurang (fail closed) — tidak pernah jatuh ke katalog diam-diam.
  // Deal turunan deterministik: bila tuple-nya berbenturan dengan histori,
  // FAIL dengan pesan yang jelas (operator memutuskan) — tidak di-re-deal
  // ke katalog, karena itu akan mengembalikan otoritas ke katalog.
  let referenceDerivedDeal = null;
  let dealt = null;
  let clash = null;
  let attempt = 0;
  if (opts.deriveFromReferences) {
    if (!referenceLearnings) {
      throw new Error('deriveFromReferences diminta tapi pembelajaran referensi tidak tersedia (data/reference-learnings/index.json tidak ditemukan)');
    }
    const derived = deriveDeal({
      selected: referenceLearnings.selected,
      principles: referenceLearnings.principles,
      brief: input,
      brandsData: opts.referenceBrands ?? null,
      benchmarks: opts.benchmarkPalettes ?? [],
      catalogPalettes: catalogs.palettes ?? [],
    });
    referenceDerivedDeal = { version: REFERENCE_DEAL_VERSION, derivation: derived.derivation };
    palettePoolNote = 'deal turunan referensi (scripts/reference-deal.mjs) — palet disintesis dari prinsip, bukan dari katalog';
    const candidate = {
      palette: derived.deal.palette,
      typePairing: derived.deal.typePairing,
      hero: derived.deal.hero,
      moment: derived.deal.moment,
      typeSystem: derived.deal.typeSystem,
      // Fase 23 (Tugas B): deal turunan referensi membawa layout
      // (komposisi section + grid + ritme spacing, diturunkan
      // reference-deal.mjs dari prinsip/layoutPatterns referensi).
      layout: derived.deal.layout,
    };
    if (usedTuples.has(tupleOf(candidate))) {
      throw new Error(
        `deal turunan referensi berbenturan dengan histori kind "${kind}" (tuple ${tupleOf(candidate)}) — deal deterministik tidak bisa di-re-deal; operator harus memutuskan (slug baru / bersihkan histori yang sudah tidak berlaku). Jangan matikan pengecekan histori.`,
      );
    }
    dealt = { ...candidate, seed: 0, attempts: 1 };
  } else {
    for (attempt = 0; attempt < MAX_DEAL_ATTEMPTS; attempt++) {
      const seed = hashSeed(`${slug}|${kind}|${attempt}${opts.seed ?? ''}`);
      const rand = mulberry32(seed);
      const pick = (arr) => arr[Math.floor(rand() * arr.length)];
      const palette = pinned.palette ?? pick(palettePool);
      const typePairing = pinned.type ?? pick(catalogs.typePairings ?? []);
      const hero = pinned.hero ?? pick(catalogs.heroes ?? []);
      const moment = pinned.moment ?? pick(catalogs.moments ?? []);
      if (!palette || !typePairing || !hero || !moment) {
        throw new Error('katalog tidak lengkap: palet/pairing/hero/momen ada yang kosong');
      }
      const candidate = { palette, typePairing, hero, moment };
      if (usedTuples.has(tupleOf(candidate))) {
        clash = tupleOf(candidate);
        continue; // re-deal with the next seed — first deal stands unless it clashes with history
      }
      dealt = { ...candidate, seed, attempts: attempt + 1 };
      clash = null;
      break;
    }
  }
  if (!dealt) {
    throw new Error(
      `tidak ada deal yang berbeda dari histori untuk kind "${kind}" setelah ${MAX_DEAL_ATTEMPTS} percobaan ` +
      `(histori ${sameKind.length} entri, tuple terakhir berbenturan: ${clash}). ` +
      `Tambah entri katalog atau hapus entri histori yang sudah tidak berlaku — jangan matikan pengecekan histori.`,
    );
  }

  const heroPlan = HERO_PLANS[dealt.hero.id] ?? GENERIC_PLAN;
  const plan = {
    tokens: (dealt.palette.tokens ?? []).slice(0, 6).map((t) => ({ name: t.name, hex: t.hex })),
    typefaces: {
      display: dealt.typePairing.display,
      text: dealt.typePairing.text,
      roles: `display "${dealt.typePairing.display}" untuk H1/kepala section; text "${dealt.typePairing.text}" untuk body/label.`,
    },
    layoutConcept: heroPlan.concept,
    asciiWireframe: heroPlan.wireframe,
    alignment: 'left',
    uniquenessPrinciple: `Satu elemen berani: ${dealt.moment.name}. Sisanya tenang dan disiplin — tanpa strip all-caps, tanpa numeral kepala section, tanpa kartu identik, tanpa fade di tiap section.`,
    boldElement: dealt.moment.name,
    // Fase 22: postur dari pembelajaran referensi (bukan verdict user).
    referencePosture: referenceLearnings?.posture ?? null,
    // Fase 23 (Tugas B): layout yang di-deal, bila ada — komposisi,
    // grid, dan ritme spacing yang dibaca design-preview.mjs. Deal
    // katalog tidak membawa layout (null eksplisit, bukan karangan).
    layout: dealt.layout ? {
      composition: dealt.layout.composition,
      grid: dealt.layout.grid,
      spacing: dealt.layout.spacing,
    } : null,
    avoid: [
      'klaster anti-default V1–V5 (lihat data/anti-default-veto.json)',
      'numeral 01/02/03 pada kepala section yang bukan urutan (V6)',
      'fade-and-slide di tiap section — hanya satu momen orkestrasi (V8)',
      // Fase 22: trade-dress guardrail dari referensi terpilih — jangan
      // salin identitas visual satu brand utuh (batas Fase 20).
      ...(referenceLearnings?.tradeDressNotes ?? []).map((n) => `jangan salin trade dress ${n.brand}: ${n.note}`),
      ...(isContract ? [] : [String(input.direction?.mustNotDo ?? '')].filter(Boolean)),
    ],
  };
  const review = uniquenessReview({ ...dealt, inputMotion: isContract ? input.motion ?? null : null }, opts.veto ?? null);
  plan.uniquenessReview = review;

  const direction = {
    version: DIRECTION_VERSION,
    slug,
    kind,
    kindSource,
    generatedFrom: isContract ? 'visual-contract.json' : 'brief.json',
    pinnedBy,
    // Fase 22: arah dari pembelajaran referensi — bisa dilacak ke brand +
    // file DESIGN.md sumbernya (selected[].source). Deal TIDAK berubah
    // karena record ini; guardrail-nya hidup di plan.avoid + plan.referencePosture.
    // Proof experiment (13 Des 2026): bila brief meminta deal turunan
    // referensi, record ini BERISI deal-nya (referenceDerivedDeal) dan
    // deal di bawah ADALAH deal turunan itu — bukan deal katalog.
    referenceLearnings,
    referenceDerivedDeal,
    deal: {
      seed: dealt.seed,
      attempts: dealt.attempts,
      palettePoolNote,
      palette: dealt.palette,
      typePairing: dealt.typePairing,
      hero: dealt.hero,
      moment: dealt.moment,
      // Fase 23 (Tugas B): layout hanya ada bila deal-nya turunan
      // referensi — deal katalog tidak membawa layout (perilaku lama
      // tidak berubah; preview mencatat ketiadaan ini, bukan mengarang).
      ...(dealt.layout ? { layout: dealt.layout } : {}),
      historyComparedAgainst: sameKind.length,
      historyClashOnFirstDeal: dealt.attempts > 1,
    },
    plan,
    contractOverrides: {
      palette: { tokens: (dealt.palette.tokens ?? []).map((t) => ({ name: t.name, hex: t.hex, role: t.role ?? 'text', roleText: t.roleText ?? '' })) },
      type: {
        families: [dealt.typePairing.display, dealt.typePairing.text].filter((v, i, a) => a.indexOf(v) === i),
        // Sistem tipe turunan referensi (hanya bila deal-nya turunan):
        // scale + bobot dibawa ke kontrak oleh apply-direction. Deal
        // katalog tidak membawa typeSystem — perilaku lama tidak berubah.
        ...(dealt.typeSystem ? {
          scale: dealt.typeSystem.scale,
          displayWeight: dealt.typeSystem.displayWeight,
          h2Weight: dealt.typeSystem.h2Weight,
        } : {}),
      },
      hero: { framing: dealt.hero.id },
      moments: [{ id: dealt.moment.id, name: dealt.moment.name, source: dealt.moment.source }],
    },
    historyTuple: tupleOf(dealt),
    paletteIdForHistory: paletteIdForTuple(dealt.palette),
  };
  return direction;
}

/**
 * Fase 22 (Pekerja C) — reuse gate: bolehkah file direction yang sudah
 * ada dipakai ulang untuk kontrak yang sedang dibangun?
 *
 * Aturan (temuan Fase 22 leg B: pipeline --contract menunjuk kontrak
 * live v15 memakai lagi direction-v13.json — Fraunces/Inter, paper
 * #F6F4EE — menimpa kontrak v15 yang system-ui + paper #F5F5F5, lalu
 * judge gagal dengan benar):
 * - COCOK = keempat sumbu deal sama dengan kontrak: palet, type
 *   pairing, hero, momen — dicek terhadap contract.directionApplied.deal
 *   DAN isi kontrak saat ini (token palet, type.families, hero.framing,
 *   moments). Satu sumbu tidak cocok = TIDAK BOLEH reuse.
 * - Palet + type TIDAK BOLEH dibandingkan dari id saja: id palet hasil
 *   pin adalah "pinned:<slug>" (berbeda slug = berbeda id walau token
 *   sama — v13 dan fresh-deal v15 sama-sama "pinned:ades-landing-page"
 *   tapi paper-nya #F6F4EE vs #F5F5F5), dan id typePairing hasil pin
 *   juga "pinned:<slug>". Yang dibandingkan adalah ISI: signature
 *   token palet (nama=hex) dan daftar families type. Id hanya fallback
 *   bila isi tidak tersedia di salah satu sisi.
 * - Versi record direction harus sama dengan DIRECTION_VERSION — file
 *   tanpa version tidak bisa dibuktikan sama, jadi ditolak (fail closed).
 * - Fungsi ini murni + total (tidak pernah throw): input yang tidak
 *   lengkap menghasilkan match:false dengan alasan, bukan crash —
 *   pemanggil (run-pipeline §4) jatuh ke fresh-deal dan mencatat
 *   alasannya di laporan tahap direction.
 *
 * Perilaku bila tidak cocok (diputuskan Fase 22 Pekerja C): FRESH-DEAL,
 * bukan eskalasi. Alasan: kontrak adalah sumber kebenaran yang sudah
 * disetujui operator; file direction basi adalah keadaan rutin setelah
 * kontrak direvisi — eskalasi akan memblokir tiap re-run. Fresh-deal
 * tidak bisa diam-diam mengembalikan arah basi karena deal baru
 * diturunkan dari input saat ini, dan penolakan reuse dicatat eksplisit
 * di step-4 (alasan per file) agar operator melihatnya. Pin operator
 * dicek TERPISAH di run-pipeline (pin menang atas reuse).
 *
 * @returns {{ match: boolean, mismatches: string[] }}
 */
export function directionMatchesContract(direction, contract) {
  const mismatches = [];
  const applied = contract?.directionApplied?.deal;
  if (!applied || typeof applied !== 'object') {
    return { match: false, mismatches: ['kontrak tidak membawa directionApplied.deal — tidak ada arah yang bisa dicocokkan'] };
  }
  const deal = direction?.deal ?? {};

  // Versi record harus sama — file tanpa version tidak bisa dibuktikan.
  if (direction?.version === undefined) {
    mismatches.push(`direction tanpa version (tidak bisa dipastikan sama dengan DIRECTION_VERSION ${DIRECTION_VERSION})`);
  } else if (direction.version !== DIRECTION_VERSION) {
    mismatches.push(`version direction ${direction.version} != DIRECTION_VERSION ${DIRECTION_VERSION}`);
  }

  // Palet: bandingkan ISI token (nama=hex), bukan id "pinned:<slug>".
  const tokenSig = (tokens) => (tokens ?? [])
    .map((t) => `${String(t?.name ?? '').toLowerCase()}=${String(t?.hex ?? '').toUpperCase()}`)
    .sort().join(';');
  const candTokens = deal.palette?.tokens ?? [];
  const contractTokens = contract?.palette?.tokens ?? [];
  const paperHex = (tokens) => (tokens ?? []).find((t) => String(t?.name ?? '').toLowerCase() === 'paper')?.hex ?? null;
  if (candTokens.length > 0 && contractTokens.length > 0) {
    if (tokenSig(candTokens) !== tokenSig(contractTokens)) {
      const cp = paperHex(contractTokens); const dp = paperHex(candTokens);
      mismatches.push(cp && dp && cp.toUpperCase() !== dp.toUpperCase()
        ? `palet tidak cocok: paper kontrak ${cp} vs direction ${dp}`
        : 'palet tidak cocok: token direction berbeda dari token kontrak');
    }
  } else {
    // Fallback id bila salah satu sisi tidak membawa token.
    const candId = direction?.paletteIdForHistory ?? deal.palette?.id ?? null;
    if (applied.palette && candId && applied.palette !== candId) {
      mismatches.push(`palet tidak cocok: directionApplied.palette ${applied.palette} vs direction ${candId} (token tidak tersedia untuk dibandingkan)`);
    } else if (!applied.palette || !candId) {
      mismatches.push('palet tidak bisa diverifikasi: directionApplied.palette / token direction tidak tersedia');
    }
  }

  // Type pairing: bandingkan families (display+text) dengan
  // contract.type.families; id hanya fallback.
  const candFamilies = [deal.typePairing?.display, deal.typePairing?.text].filter(Boolean);
  const contractFamilies = contract?.type?.families ?? [];
  const normFamilies = (arr) => [...new Set(arr.map((f) => String(f).toLowerCase()))];
  const sameFamilies = (a, b) => {
    const na = normFamilies(a); const nb = normFamilies(b);
    return na.length > 0 && na.length === nb.length
      && [...na].sort().join('|') === [...nb].sort().join('|');
  };
  if (candFamilies.length > 0 && contractFamilies.length > 0) {
    if (!sameFamilies(candFamilies, contractFamilies)) {
      mismatches.push(`type tidak cocok: kontrak ${contractFamilies.join(' + ')} vs direction ${candFamilies.join(' + ')}`);
    }
  } else if (applied.typePairing && deal.typePairing?.id && applied.typePairing !== deal.typePairing.id) {
    mismatches.push(`type tidak cocok: directionApplied.typePairing ${applied.typePairing} vs direction ${deal.typePairing.id} (families tidak tersedia untuk dibandingkan)`);
  } else if (!applied.typePairing || !deal.typePairing?.id) {
    mismatches.push('type tidak bisa diverifikasi: directionApplied.typePairing / typePairing direction tidak tersedia');
  }

  // Hero: harus sama dengan directionApplied DAN hero.framing kontrak
  // saat ini (kontrak bisa diedit operator setelah directionApplied).
  if (applied.hero && deal.hero?.id && applied.hero !== deal.hero.id) {
    mismatches.push(`hero tidak cocok: directionApplied.hero ${applied.hero} vs direction ${deal.hero.id}`);
  } else if (!applied.hero || !deal.hero?.id) {
    mismatches.push('hero tidak bisa diverifikasi: directionApplied.hero / hero direction tidak tersedia');
  }
  if (contract?.hero?.framing && deal.hero?.id && contract.hero.framing !== deal.hero.id) {
    mismatches.push(`hero tidak cocok: hero.framing kontrak saat ini ${contract.hero.framing} vs direction ${deal.hero.id}`);
  }

  // Momen: harus sama dengan directionApplied DAN terdaftar di
  // contract.moments (bila kontrak mendaftarkannya).
  if (applied.moment && deal.moment?.id && applied.moment !== deal.moment.id) {
    mismatches.push(`moment tidak cocok: directionApplied.moment ${applied.moment} vs direction ${deal.moment.id}`);
  } else if (!applied.moment || !deal.moment?.id) {
    mismatches.push('moment tidak bisa diverifikasi: directionApplied.moment / moment direction tidak tersedia');
  }
  const contractMoments = (contract?.moments ?? []).map((m) => m?.id).filter(Boolean);
  if (contractMoments.length > 0 && deal.moment?.id && !contractMoments.includes(deal.moment.id)) {
    mismatches.push(`moment tidak cocok: ${deal.moment.id} tidak terdaftar di contract.moments (${contractMoments.join(', ')})`);
  }

  // Layout (Fase 23 Tugas B): dibandingkan HANYA bila kandidat membawa
  // layout (deal turunan referensi). Kontrak yang directionApplied-nya
  // ditulis sebelum layout ada (atau direction katalog tanpa layout)
  // tidak dibandingkan pada sumbu ini — bukan alasan menolak reuse.
  if (deal.layout) {
    if (!applied.layout) {
      mismatches.push('layout tidak bisa diverifikasi: direction membawa layout turunan referensi tapi directionApplied kontrak tidak mencatat layout (kontrak diterapkan sebelum Fase 23 / apply-direction lama)');
    } else if (JSON.stringify(deal.layout) !== JSON.stringify(applied.layout)) {
      mismatches.push('layout tidak cocok: grid/komposisi/spacing direction berbeda dari yang tercatat di directionApplied kontrak');
    }
  }

  return { match: mismatches.length === 0, mismatches };
}

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/**
 * Muat palet benchmark dari kontrak contoh (Senja/Arunika/Roda Pagi/v16).
 * Dipakai deriveDeal untuk membuktikan palet sintesis BUKAN benchmark
 * (jarak aksen/paper diukur terhadap token-token ini).
 * File yang hilang dilewati dengan peringatan — bukan karangan.
 */
export function loadBenchmarkPalettes(repoRoot = REPO) {
  const out = [];
  for (const [name, rel] of [
    ['pangkas-senja', 'examples/pangkas-senja/visual-contract.json'],
    ['arunika', 'examples/arunika/visual-contract.json'],
    ['roda-pagi', 'examples/roda-pagi/visual-contract.json'],
    ['ades-landing-page-v16', 'examples/ades-landing-page/visual-contract.json'],
  ]) {
    const p = join(repoRoot, rel);
    try {
      const c = loadJson(p);
      if (Array.isArray(c?.palette?.tokens) && c.palette.tokens.length > 0) {
        out.push({ name, tokens: c.palette.tokens });
      }
    } catch {
      console.error(`PERINGATAN: palet benchmark ${name} tidak bisa dimuat dari ${rel} — dilewati (bukan karangan)`);
    }
  }
  return out;
}

function main(argv) {
  const args = argv.slice(2);
  const positional = [];
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--history') opts.history = args[++i];
    else if (a === '--catalogs') opts.catalogs = args[++i];
    else if (a === '--out') opts.out = args[++i];
    else if (a === '--record') opts.record = true;
    else if (a === '--kind') opts.kind = args[++i];
    else if (a === '--seed') opts.seed = args[++i];
    else if (a === '--slug') opts.slug = args[++i];
    else if (a === '--pin-palette') opts.pinPalette = args[++i];
    else if (a === '--pin-hero') opts.pinHero = args[++i];
    else if (a === '--pin-type') opts.pinType = args[++i];
    else if (a === '--pin-moment') opts.pinMoment = args[++i];
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/direction.mjs <brief.json|visual-contract.json> [--history <file>] [--catalogs <file>] [--out <dir>] [--record] [--kind <kind>] [--seed <n>] [--pin-palette <id>] [--pin-hero <id>] [--pin-type <id>] [--pin-moment <id>]');
      process.exit(0);
    } else if (a.startsWith('--')) {
      console.error(`unknown flag ${a}`);
      process.exit(2);
    } else positional.push(a);
  }
  if (positional.length !== 1) {
    console.error('Usage: node scripts/direction.mjs <brief.json|visual-contract.json> [flags]');
    process.exit(2);
  }
  const inputPath = resolve(positional[0]);
  if (!existsSync(inputPath)) {
    console.error(`input tidak ditemukan: ${inputPath}`);
    process.exit(1);
  }
  let input;
  try {
    input = loadJson(inputPath);
  } catch (e) {
    console.error(`input bukan JSON valid: ${e.message}`);
    process.exit(1);
  }
  const catalogsPath = resolve(opts.catalogs ?? join(REPO, 'data', 'direction-catalogs.json'));
  const historyPath = resolve(opts.history ?? join(REPO, 'data', 'direction-history.json'));
  const catalogs = loadJson(catalogsPath);
  const history = existsSync(historyPath) ? loadJson(historyPath) : { entries: [] };
  // Fase 18: veto anti-default penuh (V1–V8) dimuat di sini dan dibawa
  // ke deal — uniquenessReview tidak lagi menerima null diam-diam.
  const vetoPath = join(REPO, 'data', 'anti-default-veto.json');
  opts.veto = existsSync(vetoPath) ? loadJson(vetoPath) : null;
  if (!opts.veto) console.error('PERINGATAN: data/anti-default-veto.json tidak ditemukan — uniquenessReview hanya mengevaluasi V1/V2 inline');
  // Fase 22: indeks pembelajaran referensi (bila ada) — direction tetap
  // jalan tanpanya; tidak ada fallback karangan.
  const refIndexPath = join(REPO, 'data', 'reference-learnings', 'index.json');
  const refContradictionsPath = join(REPO, 'data', 'reference-learnings', 'contradictions.json');
  if (existsSync(refIndexPath)) {
    opts.referenceIndex = loadJson(refIndexPath);
    opts.referenceContradictions = existsSync(refContradictionsPath)
      ? (loadJson(refContradictionsPath).candidates ?? [])
      : [];
  } else {
    console.error('PERINGATAN: data/reference-learnings/index.json tidak ditemukan — direction tanpa pembelajaran referensi (Fase 22)');
  }
  // Proof experiment (13 Des 2026): brands.json (palet + tipografi
  // referensi) + palet benchmark (Senja/Arunika/Roda Pagi/v16 — dari
  // kontrak contoh, bukan karangan) untuk deriveDeal.
  const refBrandsPath = join(REPO, 'data', 'reference-learnings', 'brands.json');
  if (existsSync(refBrandsPath)) opts.referenceBrands = loadJson(refBrandsPath);
  opts.benchmarkPalettes = loadBenchmarkPalettes();
  // Opt-in deal turunan referensi: HANYA bila brief memintanya
  // (brief.direction.deriveFromReferences === true). Kontrak tidak
  // membawa flag ini — deal kontrak tetap dari katalog/pin.
  opts.deriveFromReferences = input?.direction?.deriveFromReferences === true;
  if (opts.deriveFromReferences && opts.benchmarkPalettes.length === 0) {
    console.error('DIRECTION FAIL: deriveFromReferences diminta tapi tidak satu pun palet benchmark bisa dimuat — verifikasi "bukan benchmark" akan vakum.');
    process.exit(1);
  }
  opts.inputPath = inputPath;
  let direction;
  try {
    direction = dealDirection({ input, catalogs, history, opts });
  } catch (e) {
    console.error(`DIRECTION FAIL: ${e.message}`);
    process.exit(1);
  }
  const outDir = resolve(opts.out ?? join(REPO, 'direction'));
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, `${direction.slug}-direction.json`);
  writeFileSync(outPath, `${JSON.stringify(direction, null, 2)}\n`);
  if (opts.record) {
    const entry = {
      slug: direction.slug,
      kind: direction.kind,
      date: new Date().toISOString().slice(0, 10),
      palette: direction.paletteIdForHistory,
      typePairing: direction.deal.typePairing.id,
      hero: direction.deal.hero.id,
      moment: direction.deal.moment.id,
      source: outPath,
    };
    history.entries = history.entries ?? [];
    history.entries.push(entry);
    writeFileSync(historyPath, `${JSON.stringify(history, null, 2)}\n`);
    console.log(`history recorded: ${direction.historyTuple}`);
  }
  console.log(`DIRECTION: ${direction.slug} kind=${direction.kind} palette=${direction.deal.palette.id} hero=${direction.deal.hero.id} moment=${direction.deal.moment.id} attempts=${direction.deal.attempts} -> ${outPath}`);
  if (direction.plan.uniquenessReview.similarPromptWouldArriveHere) {
    console.log(`UNIQUENESS REVIEW: similar prompt WOULD arrive here (${direction.plan.uniquenessReview.firedClusters.map((c) => c.cluster).join(', ')}) — kompensasi dicatat di plan.uniquenessReview.changes`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv);
}
