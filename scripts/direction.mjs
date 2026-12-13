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
 *   palette + type pairing + hero framing + dealt moment + layout are
 *   DERIVED from the reference learnings (scripts/reference-deal.mjs,
 *   fail-closed, deterministic) — the DEFAULT path since Fase 24 (D15).
 *   The seeded-PRNG catalog deal (data/direction-catalogs.json) is an
 *   EXPLICIT OPT-IN only (brief.direction.useCatalogDeal === true, or
 *   CLI --use-catalog-deal): every catalog entry is a face that has
 *   already been used (ades-v9, roda-pagi, pangkas-senja, arunika,
 *   registry-proof), so the catalog must never again be the silent
 *   default. The catalog stays as the history/distance benchmark
 *   (deriveDeal proves the synthesised palette differs from every
 *   catalog palette, by hex) — not as a deal source.
 *   First deal stands; re-deal only on a history clash (catalog path).
 *   A reference-derived deal that clashes with history FAILS loudly —
 *   a deterministic deal cannot be re-dealt (the operator decides).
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
 * copy verbatim). Since Fase 24 (D15) the catalog is an OPT-IN-ONLY
 * deal source (see above) and the history/distance benchmark for the
 * reference-derived deal — never the silent default.
 *
 * Usage:
 *   node scripts/direction.mjs <brief.json|visual-contract.json>
 *     [--history data/direction-history.json]
 *     [--catalogs data/direction-catalogs.json]
 *     [--out <dir>] [--record] [--kind <kind>] [--seed <n>]
 *     [--pin-palette <id>] [--pin-hero <id>] [--pin-type <id>] [--pin-moment <id>]
 *     [--use-catalog-deal]
 *   Writes <out>/<slug>-direction.json. Exit 0 on a deal, 1 when no
 *   deal is possible (catalog exhausted for this kind) or the input is
 *   invalid, 2 on usage error.
 *   --record appends the deal to the history file (one entry per build).
 *   --use-catalog-deal (or brief.direction.useCatalogDeal === true) is
 *   the ONLY way to deal from the catalog; without it the deal is
 *   derived from the references (fail-closed when the evidence is missing).
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectReferences, principlesFor, conflictsFor, postureFor } from './reference-learnings.mjs';
import { deriveDeal, deriveLayout, REFERENCE_DEAL_VERSION } from './reference-deal.mjs';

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
  // Brand/field hex dicari dari ROLE (Fase 24 A1/C4: nama token baru
  // ground/band/canvas/primary/muted/field; nama lama ink/paper/slate
  // hanya fallback untuk palet lama yang masih bernama begitu).
  const tokens = dealt.palette.tokens ?? [];
  const roleOf = (t) => String(t.role ?? '');
  const brandTok = tokens.find((t) => roleOf(t) === 'brand')
    ?? tokens.find((t) => t.name === 'ground') ?? tokens.find((t) => t.name === 'ink') ?? tokens.find((t) => t.name === 'bg') ?? null;
  const brandHex = brandTok?.hex ?? hexes.ground ?? hexes.ink ?? hexes.bg ?? null;
  // Signal token: short role "signal" (brief.json) OR prose role/roleText
  // containing "signal"/"accent" (visual-contract.json) OR a token named
  // orange/amber/signal/primary/wa. Contract tokens carry prose roles, so a
  // role === 'signal' test alone would silently find nothing (found live
  // 12 Des: V2 did not fire on the v9 palette for exactly this reason).
  const signalToken = tokens.find((t) => t.role === 'signal')
    ?? tokens.find((t) => /signal|accent/i.test(`${t.role ?? ''} ${t.roleText ?? ''}`))
    ?? tokens.find((t) => ['orange', 'amber', 'signal', 'primary', 'wa'].includes(String(t.name).toLowerCase()));
  // V1: field near #F4F1EA + terracotta accent near #D97757.
  // Luminansi (dipakai di sini sebelum definisi `lum` di bawah — helper
  // lokal agar urutan tidak bergantung pada definisi yang lebih jauh).
  const lumOf = (hex) => {
    if (!hex) return null;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const fieldTok = tokens.filter((t) => roleOf(t) === 'background')
    .sort((a, b) => (lumOf(b.hex) ?? 0) - (lumOf(a.hex) ?? 0))[0]
    ?? tokens.find((t) => t.name === 'canvas') ?? tokens.find((t) => t.name === 'paper') ?? null;
  const fieldHex = fieldTok?.hex ?? hexes.canvas ?? hexes.paper ?? hexes.bg ?? null;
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
  // indeks. Fase 24 (D15): sejak derivasi menjadi jalur DEFAULT,
  // selected + principles di sini JUGA menjadi bahan deal (deriveDeal) —
  // bukan lagi sekadar guardrail. TIDAK memakai verdict user. Bila
  // indeks tidak diteruskan (opts), record null dan deal GAGAL fail-closed
  // (kecuali jalur katalog opt-in yang juga butuh layout dari referensi)
  // — tidak ada fallback karangan.
  let referenceLearnings = null;
  if (opts.referenceIndex) {
    const selected = selectReferences({ kind, kindText, index: opts.referenceIndex, brief: isContract ? null : input });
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
  // Fase 24 (A1/C4): perbandingan dilakukan atas HEX saja (bukan
  // nama=hex) — setelah rename, nama token deal (ground/band/canvas/…)
  // berbeda dari nama katalog (ink/slate/paper/…); banding nama akan
  // selalu lolos walau hex-nya sama persis.
  const paletteIdForTuple = (pal) => {
    const sig = (toks) => (toks ?? []).map((t) => String(t.hex).toUpperCase()).sort().join(';');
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

  // Fase 24 (D15): deal DITURUNKAN dari referensi adalah JALUR DEFAULT.
  // Deal katalog (PRNG ber-seed atas data/direction-catalogs.json) hanya
  // bila brief/operator memintanya EKSPLISIT
  // (brief.direction.useCatalogDeal === true, atau CLI --use-catalog-deal).
  // deriveDeal THROW bila bukti kurang (fail closed) — tidak pernah jatuh
  // ke katalog diam-diam. Deal turunan deterministik: bila tuple-nya
  // berbenturan dengan histori, FAIL dengan pesan yang jelas (operator
  // memutuskan) — tidak di-re-deal ke katalog, karena itu akan
  // mengembalikan otoritas ke katalog.
  // Axis yang dipatok brief/kontrak TIDAK di-deal ulang (prinsip D1:
  // "brief menang"): palet/tipe/hero/momen yang dipatok menimpa hasil
  // derivasi pada sumbu itu; layout selalu dari derivasi (tidak ada
  // sumbu layout yang bisa dipatok).
  // Fase 24 (C-14): deal TANPA layout THROW di sini (fail-closed) —
  // plan.layout tidak lagi boleh null. Jalur katalog opt-in pun WAJIB
  // membawa layout, diturunkan via deriveLayout() (sumbu layout
  // reference-deal), bukan dari katalog — katalog tidak membawa layout.
  let referenceDerivedDeal = null;
  let dealt = null;
  let clash = null;
  let attempt = 0;
  const useCatalogDeal = opts.useCatalogDeal === true;
  if (!useCatalogDeal) {
    if (!referenceLearnings) {
      throw new Error('deal turunan referensi adalah jalur default, tapi pembelajaran referensi tidak tersedia (data/reference-learnings/index.json tidak ditemukan) — tidak bisa menurunkan deal; jangan pakai katalog diam-diam (opt-in eksplisit: brief.direction.useCatalogDeal=true atau CLI --use-catalog-deal)');
    }
    const derived = deriveDeal({
      selected: referenceLearnings.selected,
      principles: referenceLearnings.principles,
      brief: input,
      brandsData: opts.referenceBrands ?? null,
      benchmarks: opts.benchmarkPalettes ?? [],
      catalogPalettes: catalogs.palettes ?? [],
      referenceIndex: opts.referenceIndex ?? null,
      // Fase 26: pool tambang sebagai tier bukti ketiga (lihat
      // docs/qa/direction-wiring.md). Tanpa pool (null) perilaku lama.
      directionAxes: opts.directionAxes ?? null,
    });
    referenceDerivedDeal = { version: REFERENCE_DEAL_VERSION, derivation: derived.derivation };
    palettePoolNote = 'deal turunan referensi (scripts/reference-deal.mjs) — palet disintesis dari prinsip, bukan dari katalog';
    const candidate = {
      palette: pinned.palette ?? derived.deal.palette,
      typePairing: pinned.type ?? derived.deal.typePairing,
      hero: pinned.hero ?? derived.deal.hero,
      moment: pinned.moment ?? derived.deal.moment,
      // Fase 27 Bagian 4: slot deal baru hanya bila pool dimuat
      // (derived.deal membawa anatomy/motion/density); tanpa pool kunci
      // tidak ada — bentuk deal v1 dipertahankan persis. Jalur katalog
      // tidak membawa slot (deriveLayout tidak menurunkan slot).
      ...(derived.deal.anatomy ? { anatomy: derived.deal.anatomy } : {}),
      ...(derived.deal.motion ? { motion: derived.deal.motion } : {}),
      ...(derived.deal.density ? { density: derived.deal.density } : {}),
      // Sistem tipe turunan hanya berlaku bila tipenya tidak dipatok —
      // tipe yang dipatok membawa families-nya sendiri.
      ...(pinned.type ? {} : { typeSystem: derived.deal.typeSystem }),
      layout: derived.deal.layout,
    };
    if (usedTuples.has(tupleOf(candidate))) {
      throw new Error(
        `deal turunan referensi berbenturan dengan histori kind "${kind}" (tuple ${tupleOf(candidate)}) — deal deterministik tidak bisa di-re-deal; operator harus memutuskan (slug baru / bersihkan histori yang sudah tidak berlaku). Jangan matikan pengecekan histori.`,
      );
    }
    dealt = { ...candidate, seed: 0, attempts: 1 };
  } else {
    // OPT-IN EKSPLISIT: deal katalog (PRNG ber-seed). Layout tetap wajib
    // dan tetap diturunkan dari referensi (deriveLayout) — katalog tidak
    // membawa layout; bila bukti layout tidak ada, deriveLayout THROW
    // (fail-closed) dan deal katalog gagal — bukan jalan tanpa layout.
    // Daftar section untuk komposisi: brief.features.sections; bila
    // inputnya KONTRAK (bukan brief), pakai section kontrak yang
    // dideklarasikan (id/name) — itu deklarasi, bukan karangan. Brief
    // tanpa section tetap THROW (fail-closed).
    if (!referenceLearnings) {
      throw new Error('deal katalog (opt-in eksplisit) tetap wajib membawa layout turunan referensi (Fase 24 C-14), tapi pembelajaran referensi tidak tersedia (data/reference-learnings/index.json tidak ditemukan) — tidak bisa menurunkan layout; tanpa layout tidak ada deal');
    }
    const layoutSections = input.features?.sections
      ?? (input.sections ?? []).map((s) => s?.id ?? s?.name).filter((x) => typeof x === 'string' && x.length > 0);
    const layoutBrief = { ...input, features: { ...(input.features ?? {}), sections: layoutSections } };
    const { layout: catalogLayout, derivation: layoutDerivation } = deriveLayout({
      selected: referenceLearnings.selected,
      principles: referenceLearnings.principles,
      brief: layoutBrief,
      brandsData: opts.referenceBrands ?? null,
      referenceIndex: opts.referenceIndex ?? null,
      // Fase 26: pool tambang sebagai tier bukti ketiga (lihat
      // docs/qa/direction-wiring.md). Tanpa pool (null) perilaku lama.
      directionAxes: opts.directionAxes ?? null,
    });
    referenceDerivedDeal = { version: REFERENCE_DEAL_VERSION, derivation: layoutDerivation, catalogOptIn: true };
    palettePoolNote = 'deal katalog OPT-IN eksplisit (brief.direction.useCatalogDeal / CLI --use-catalog-deal) — palet/tipe/hero/momen dari katalog, layout diturunkan dari referensi (deriveLayout)';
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
      const candidate = { palette, typePairing, hero, moment, layout: catalogLayout };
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
  // Fase 24 (C-14, sisi direction): deal tanpa layout tidak boleh lolos
  // ke plan — THROW dengan pesan jelas, bukan plan.layout: null.
  if (!dealt.layout) {
    throw new Error('deal tanpa layout — direction gagal fail-closed (Fase 24 C-14): setiap deal wajib membawa layout turunan referensi (komposisi + grid + spacing); plan.layout: null tidak lagi ada');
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
    // Fase 23 (Tugas B) + Fase 24 (C-14): layout SELALU ada — deal tanpa
    // layout sudah THROW di atas, jadi plan.layout tidak pernah null lagi.
    // Komposisi, grid, dan ritme spacing dibaca design-preview.mjs.
    layout: {
      composition: dealt.layout.composition,
      grid: dealt.layout.grid,
      spacing: dealt.layout.spacing,
    },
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
    // Fase 24 (D15): jalur default adalah deal turunan referensi — record
    // ini BERISI deal-nya (referenceDerivedDeal) dan deal di bawah ADALAH
    // deal turunan itu. Pada jalur katalog opt-in, record ini hanya berisi
    // derivasi LAYOUT (catalogOptIn: true); palet/tipe/hero/momen-nya dari
    // katalog atas permintaan eksplisit operator.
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
      // Fase 27 Bagian 4: slot deal baru — hanya bila deal turunan
      // referensi membawanya (pool dimuat; dealt.anatomy/motion/density
      // dari deriveDeal). Jalur katalog tidak membawa slot (kunci tidak
      // ada, bentuk deal v1). historyTuple tidak memakai slot (tupleOf
      // hanya palet/hero/momen) — jarak antardeal adalah tugas worker 2.
      ...(dealt.anatomy ? { anatomy: dealt.anatomy } : {}),
      ...(dealt.motion ? { motion: dealt.motion } : {}),
      ...(dealt.density ? { density: dealt.density } : {}),
      // Fase 24 (C-14): layout selalu ada (deal tanpa layout THROW di atas).
      layout: dealt.layout,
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
  // Fase 25 (Pekerja C): emisi axisCoverage — kedudukan kedelapan sumbu
  // dihitung dari derivation yang dipakai direction ini (turunan referensi
  // maupun layout katalog opt-in). Dihitung DI SINI (bukan di CLI) agar
  // dealDirection() murni + testable dan file direction.json selalu
  // membawa coverage yang konsisten dengan derivation-nya. Deal TIDAK
  // berubah karena penambahan ini (axisCoverage field baru di record,
  // bukan di deal) — baseline deal Kalimas tetap byte-identik.
  direction.axisCoverage = computeAxisCoverage(direction);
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
  // Token lantai halaman: `canvas` (kosakata Fase 24 A1/C4), fallback
  // `paper` untuk kontrak/direction lama yang masih bernama begitu.
  const floorHex = (tokens) => (tokens ?? []).find((t) => ['canvas', 'paper'].includes(String(t?.name ?? '').toLowerCase()))?.hex ?? null;
  const floorName = (tokens) => (tokens ?? []).find((t) => ['canvas', 'paper'].includes(String(t?.name ?? '').toLowerCase()))?.name ?? 'canvas';
  if (candTokens.length > 0 && contractTokens.length > 0) {
    if (tokenSig(candTokens) !== tokenSig(contractTokens)) {
      const cp = floorHex(contractTokens); const dp = floorHex(candTokens);
      mismatches.push(cp && dp && cp.toUpperCase() !== dp.toUpperCase()
        ? `${floorName(contractTokens)} kontrak ${cp} vs direction ${dp}`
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

// ---------------------------------------------------------------------------
// Fase 25 (Pekerja C) — axisCoverage: kedudukan kedelapan sumbu arah desain.
//
// Bentuk + aturan ambang mengikat docs/qa/direction-schema.md (Pekerja A)
// dan schemas/direction-v1.schema.json:
// - Kedelapan sumbu SELALU ditulis (komposisi, grid, ritme, tipografi,
//   anatomi, imagery, motion, densitas); sumbu yang tidak dideklarasikan
//   = FAIL gate. Tiap entri persis {status, value, rule, sources, notes}.
// - gap: value null, rule null, sources [], notes WAJIB memuat satu entri
//   berawalan "reason: ".
// - sourced/fallback-corpus: value + rule string non-kosong, sources
//   non-empty {brand, source, principle}.
// - default-flagged: sources[].source harus "default:ades:<nama>" atau
//   "catalog:<id>".
// - Pemetaan derivasi → sumbu: canvas/palette/palette-gate/
//   palette-verification/layout-composition → komposisi; type → tipografi;
//   hero/moment → imagery (moment dicatat di imagery SAJA — motion tetap
//   gap kecuali ada bukti koreografi); layout-grid → grid;
//   layout-spacing → ritme.
// - Klasifikasi per sumbu:
//   * sourced — ada entri derivasi pemetaan yang mengutip prinsip dari
//     referensi TERPILIH (referenceLearnings.selected), ATAU aturan
//     berdiri tercatat dengan kesepakatan >= 2 brand. Satu-satunya aturan
//     berdiri yang dikenal saat ini adalah tangga LY-S3 spacing
//     (rule berawalan "LY-S3", tiap anak tangga disepakati >= 2 brand);
//     lintas-korpus by design dicatat di notes ritme, bukan fallback.
//     Aturan berdiri lain TIDAK boleh ditambahkan diam-diam — tambah
//     eksplisit di sini (fail-closed).
//   * fallback-corpus — tidak ada bukti terpilih, tapi bukti ada dari
//     korpus (entri derivasi pemetaan yang prinsipnya semua dari
//     non-terpilih, ATAU entri ly-fallback menyebut sumbu itu di notes).
//     Entri ly-fallback sendiri membawa principles: [] — sources
//     dipulihkan dari prinsip entri pemetaan itu (korpus) atau, bila
//     tidak ada, dari brand yang disebut di notes LY-FALLBACK
//     (lookup design-md/<brand>/DESIGN.md); sources kosong pada
//     fallback-corpus = FAIL skema, jadi tidak pernah dibiarkan kosong.
//   * default-flagged — nilai dari katalog opt-in
//     (referenceDerivedDeal.catalogOptIn === true): palet/tipe/hero/momen
//     dari katalog, sources "catalog:<id>".
//   * gap — tidak ada entri derivasi yang memetakan ke sumbu itu (atau
//     entrinya ada tapi tanpa prinsip yang dikutip) — value null, notes
//     wajib reason.
// - Pin operator (pinnedBy) TIDAK mengubah status: pin adalah pilihan
//   eksplisit operator atas nilai deal (seperti pengecualian katalog —
//   pilihan eksplisit operator bukan klaim mesin); derivasi tetap
//   mendokumentasikan bukti yang dimiliki mesin untuk sumbu itu. Yang
//   dijaga: `value` selalu dibangun dari DEAL (nilai yang benar-benar
//   dipakai), dan pin dicatat di notes.
// - Daftar referensi terpilih tidak tercatat (referenceLearnings kosong)
//   → prinsip yang dikutip dianggap bukti korpus (fallback-corpus),
//   bukan sourced — "terpilih" tidak bisa dibuktikan tanpa daftarnya.
export const DIRECTION_AXES = ['komposisi', 'grid', 'ritme', 'tipografi', 'anatomi', 'imagery', 'motion', 'densitas'];
export const CORE_DIRECTION_AXES = ['komposisi', 'grid', 'ritme', 'tipografi', 'imagery'];
export const NON_CORE_DIRECTION_AXES = ['anatomi', 'motion', 'densitas'];

const DERIVATION_TO_AXIS = {
  canvas: 'komposisi',
  palette: 'komposisi',
  'palette-gate': 'komposisi',
  'palette-verification': 'komposisi',
  type: 'tipografi',
  hero: 'imagery',
  moment: 'imagery',
  // Fase 27 Bagian 4: slot deal baru (anatomy/motion/density) memetakan
  // ke sumbu non-inti. Tanpa pool, entri ini tidak ada (deal bentuk v1)
  // dan sumbu-sumbu itu tetap gap seperti sebelumnya.
  anatomy: 'anatomi',
  motion: 'motion',
  density: 'densitas',
  'layout-composition': 'komposisi',
  'layout-grid': 'grid',
  'layout-spacing': 'ritme',
};

// Kata kunci di notes entri ly-fallback → sumbu yang diisinya (skema:
// "ly-fallback → sumbu yang disebut di notes-nya"). "ritme" di sini
// adalah ritme BAND selang-seling (layout-composition → komposisi),
// bukan spacing antar-section (ritme) — spacing LY-S3 bukan fallback.
const LY_FALLBACK_KEYWORDS = [
  { re: /\bcanvas\b/i, axis: 'komposisi' },
  { re: /one-accent|hue aksen/i, axis: 'komposisi' },
  { re: /\btipografi\b/i, axis: 'tipografi' },
  { re: /\bhero\b/i, axis: 'imagery' },
  { re: /\bmomen\b/i, axis: 'imagery' },
  { re: /\britme\b/i, axis: 'komposisi' },
  { re: /\bgrid\b/i, axis: 'grid' },
];

// Alasan gap (teks dari axis-map §2 / golden fixture Fase 25 — generik,
// bukan spesifik Kalimas; dipakai apa adanya untuk sumbu yang kosong).
const GAP_REASONS = {
  komposisi: 'tidak ada entri derivasi yang memetakan ke komposisi — sumbu inti kosong (direction tidak bisa men-drive bentuk distinct pada sumbu ini)',
  grid: 'tidak ada entri derivasi yang memetakan ke grid — sumbu inti kosong (direction tidak bisa men-drive bentuk distinct pada sumbu ini)',
  ritme: 'tidak ada entri derivasi yang memetakan ke ritme — sumbu inti kosong (direction tidak bisa men-drive bentuk distinct pada sumbu ini)',
  tipografi: 'tidak ada entri derivasi yang memetakan ke tipografi — sumbu inti kosong (direction tidak bisa men-drive bentuk distinct pada sumbu ini)',
  anatomi: 'tidak ada prinsip referensi yang membedakan bentuk komponen (price-board vs ledger, sistem radius per-deal, preselect form) — bentuk komponen belum diturunkan; lihat axis-map §2 ANA (11 kekosongan, terbanyak kedua)',
  imagery: 'tidak ada entri derivasi yang memetakan ke imagery — sumbu inti kosong (direction tidak bisa men-drive bentuk distinct pada sumbu ini)',
  motion: 'tidak ada bukti koreografi motion dari referensi terpilih — moment (lightbox-gallery) dicatat di imagery saja, bukan motion (keputusan Fase 25); motion tetap gap kecuali ada bukti koreografi',
  densitas: 'tidak ada angka densitas dari referensi — accent-discipline (airbnb \'One accent, used scarcely\') adalah arah, bukan angka; anggaran aksen (signalPlacements/signalMaxElements) wajib dideklarasikan di kontrak, bukan diturunkan dari referensi (axis-map §2 DEN)',
};
const GAP_EXTRA_NOTES = {
  anatomi: ['Bentuk harga mengikuti ledger internal Fase 14 (provenance internal, bukan turunan referensi) — dinyatakan apa adanya, bukan diklaim dari referensi'],
  motion: ['Tidak ada prinsip brand untuk smooth-scroll/WebGL/scrub-parallax sebagai pengganti (axis-map §2 MOT, 8 kekosongan) — lenis/ogl di build adalah runtime generik, bukan arah desain'],
};

function normNotes(n) {
  if (Array.isArray(n)) return n.filter((x) => typeof x === 'string');
  if (typeof n === 'string') return [n];
  return [];
}

function dedupSources(principles) {
  const seen = new Set();
  const out = [];
  for (const p of principles ?? []) {
    const brand = String(p?.brand ?? '');
    const source = String(p?.source ?? '');
    const principle = String(p?.principle ?? '');
    if (!brand || !source || !principle) continue;
    const key = `${brand}|${source}|${principle}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ brand, source, principle });
  }
  return out;
}

// "LY-S3: ..." → { prefix: "LY-S3", body: "..." }; tanpa kode → prefix null.
function splitRule(rule) {
  const m = /^([A-Z]{2}-[A-Z0-9/+]+):\s*(.*)$/s.exec(String(rule ?? ''));
  if (m) return { prefix: m[1], body: m[2] };
  return { prefix: null, body: String(rule ?? '') };
}

// Gabungan rule dari beberapa entri derivasi: "CD-1/2/3 + PL-1/2/3 + LY-C1:
// <bodi pertama>; <bodi kedua>; ...". Satu entri → rule-nya apa adanya.
function combinedRule(entries) {
  const withRule = entries.filter((e) => String(e?.rule ?? '').length > 0);
  if (withRule.length === 0) return '';
  if (withRule.length === 1) return String(withRule[0].rule);
  const parts = withRule.map((e) => splitRule(e.rule));
  if (parts.every((p) => p.prefix)) {
    return `${parts.map((p) => p.prefix).join(' + ')}: ${parts.map((p) => p.body).filter(Boolean).join('; ')}`;
  }
  return withRule.map((e) => String(e.rule)).join(' | ');
}

// Ringkasan nilai sumbu dari DEAL (nilai yang benar-benar dipakai —
// bukan dari derivasi pra-pin). Dipakai untuk komposisi/grid/ritme dan
// sebagai fallback bila entri derivasi tidak membawa value.
function dealValueForAxis(axis, direction) {
  const deal = direction?.deal ?? {};
  if (axis === 'komposisi') {
    const toks = deal.palette?.tokens ?? [];
    const hexOf = (names) => {
      for (const n of names) {
        const t = toks.find((x) => x.name === n);
        if (t?.hex) return t.hex;
      }
      return null;
    };
    const canvas = hexOf(['canvas', 'paper']);
    const ground = hexOf(['ground', 'ink']);
    const band = hexOf(['band']);
    const primary = hexOf(['primary', 'orange', 'signal']);
    const n = deal.layout?.composition?.sections?.length ?? null;
    const rhythm = deal.layout?.composition?.rhythm ?? null;
    const hero = deal.hero?.id ?? null;
    const parts = [];
    if (canvas) parts.push(`kanvas ${canvas}`);
    if (ground || band) parts.push(`band selang-seling (ground ${ground ?? '?'} / band ${band ?? '?'})`);
    if (primary) parts.push(`aksen ${primary}`);
    if (n !== null) parts.push(`komposisi ${n} section${rhythm ? ` (ritme ${rhythm})` : ''}`);
    if (hero) parts.push(`hero ${hero}`);
    return parts.length ? parts.join('; ') : null;
  }
  if (axis === 'grid') {
    const g = deal.layout?.grid;
    return g ? `contentMaxWidthPx ${g.contentMaxWidthPx}; columns ${g.columns}; gutterPx ${g.gutterPx}` : null;
  }
  if (axis === 'ritme') {
    const s = deal.layout?.spacing;
    if (!s) return null;
    const ladder = [...new Set(s.sectionGapsPx ?? [])].sort((a, b) => a - b);
    return `sectionGapsPx [${(s.sectionGapsPx ?? []).join(', ')}] (siklus tangga LY-S3 [${ladder.join(', ')}]px); sectionPaddingPx ${s.sectionPaddingPx}; scalePx [${(s.scalePx ?? []).join(', ')}] (basis ${s.basePx ?? 8}pt)`;
  }
  if (axis === 'tipografi') {
    const tp = deal.typePairing;
    return tp ? `${tp.display} (display) + ${tp.text} (text)` : null;
  }
  if (axis === 'imagery') {
    const h = deal.hero?.id;
    const m = deal.moment?.id;
    return (h || m) ? `hero ${h ?? '?'}; moment ${m ?? '?'}` : null;
  }
  // Fase 27 Bagian 4: ringkasan slot deal baru. Tanpa slot di deal
  // (pool tidak dimuat / jalur katalog) kembalikan null — valueFor()
  // lalu jatuh ke nilai entri derivasi, atau null bila tidak ada entri.
  if (axis === 'anatomi') {
    const a = deal.anatomy;
    return a ? `button ${a.button?.radius ?? '?'} ${a.button?.radiusPx ?? '?'}px / ${a.button?.padding ?? '?'}; card ${a.card?.radiusPx ?? '?'}px; input ${a.input?.radiusPx ?? '?'}px; shadow ${a.shadow ?? '?'}; divider ${a.divider ?? '?'}` : null;
  }
  if (axis === 'motion') {
    const m = deal.motion;
    return m ? `hover ${m.hover ?? '?'}; scroll pacing ${m.scrollPacing ?? '?'}; marquee ${m.marquee ?? '?'}; durationMs ${m.durationMs ?? 'null (gap)'}` : null;
  }
  if (axis === 'densitas') {
    const d = deal.density;
    return d ? `accent ${d.accent ?? '?'}; rhythm ${d.rhythm ?? '?'}; card gap ${d.cardGapPx ?? '?'}px; signalBudget ${d.signalBudget ?? 'null (gap)'}` : null;
  }
  return null;
}

/**
 * Hitung axisCoverage dari direction record. Murni (tidak membaca file):
 * derivation yang dipakai direction (referenceDerivedDeal.derivation),
 * daftar referensi terpilih (referenceLearnings.selected), flag katalog
 * opt-in (referenceDerivedDeal.catalogOptIn), deal + pinnedBy.
 * Selalu mengembalikan kedelapan sumbu (tidak ada yang dihilangkan
 * diam-diam). Bentuk tiap entri persis {status, value, rule, sources,
 * notes} sesuai schemas/direction-v1.schema.json.
 */
export function computeAxisCoverage(direction) {
  const derivation = direction?.referenceDerivedDeal?.derivation ?? [];
  const catalogOptIn = direction?.referenceDerivedDeal?.catalogOptIn === true;
  const deal = direction?.deal ?? {};
  const selectedBrands = new Set(
    (direction?.referenceLearnings?.selected ?? []).map((s) => s?.brand).filter(Boolean),
  );
  const selectedKnown = selectedBrands.size > 0;
  const pinnedBy = direction?.pinnedBy ?? {};
  const entriesByAxis = {};
  for (const axis of DIRECTION_AXES) entriesByAxis[axis] = [];
  for (const e of derivation) {
    const axis = DERIVATION_TO_AXIS[e?.axis];
    if (axis) entriesByAxis[axis].push(e);
  }
  const lyEntry = derivation.find((e) => e?.axis === 'ly-fallback') ?? null;
  const lyNotes = normNotes(lyEntry?.notes);
  const lyAxes = new Set();
  for (const note of lyNotes) {
    for (const kw of LY_FALLBACK_KEYWORDS) {
      if (kw.re.test(note)) lyAxes.add(kw.axis);
    }
  }
  // Kosakata brand untuk pemulihan sources fallback-corpus dari notes
  // LY-FALLBACK: semua brand yang dikutip di derivation + terpilih.
  const brandVocabulary = new Set(selectedBrands);
  for (const e of derivation) {
    for (const p of e?.principles ?? []) {
      if (p?.brand) brandVocabulary.add(p.brand);
    }
  }

  const out = {};
  for (const axis of DIRECTION_AXES) {
    const entries = entriesByAxis[axis];
    const withPrinciples = entries.filter((e) => Array.isArray(e.principles) && e.principles.length > 0);
    // Bukti terpilih: entri yang mengutip >= 1 prinsip dari referensi
    // TERPILIH. Aturan berdiri: hanya LY-S3 (rule berawalan "LY-S3",
    // prinsip dari >= 2 brand) — aturan berdiri lain harus ditambah
    // eksplisit di sini, tidak boleh lolos diam-diam.
    const selectedEntries = withPrinciples.filter((e) =>
      e.principles.some((p) => selectedBrands.has(p.brand)));
    const standingEntries = withPrinciples.filter((e) => {
      if (splitRule(e.rule).prefix !== 'LY-S3') return false;
      return new Set(e.principles.map((p) => p.brand)).size >= 2;
    });
    const determining = [...new Set([...selectedEntries, ...standingEntries])];
    const pinnedNote = (() => {
      if (axis === 'komposisi' && pinnedBy.palette) return `Palet dipatok ${pinnedBy.palette} — nilai palet deal bukan hasil derivasi; status di sini bertumpu pada bukti derivasi yang dimiliki mesin (komposisi layout + kanvas/palet pra-pin).`;
      if (axis === 'tipografi' && pinnedBy.type) return `Tipe dipatok ${pinnedBy.type} — nilai tipe deal bukan hasil derivasi; rule di atas adalah aturan derivasi kandidat pra-pin.`;
      if (axis === 'imagery' && pinnedBy.hero) return `Hero dipatok ${pinnedBy.hero} — nilai hero deal bukan hasil derivasi; rule di atas adalah aturan derivasi kandidat pra-pin.`;
      if (axis === 'imagery' && pinnedBy.moment) return `Momen dipatok ${pinnedBy.moment} — nilai momen deal bukan hasil derivasi; rule di atas adalah aturan derivasi kandidat pra-pin.`;
      return null;
    })();
    const catalogNote = (axis === 'komposisi' && catalogOptIn)
      ? `Palet deal dari katalog (catalog:${deal.palette?.id ?? '?'}) — pilihan eksplisit operator; status sourced di sini bertumpu pada komposisi layout turunan referensi, bukan pada palet katalog.`
      : null;

    // Nilai sumbu: dari deal bila ada (nilai yang benar-benar dipakai),
    // kecuali tipografi/imagery yang ringkasannya dari entri derivasi.
    const valueFor = () => {
      if (axis === 'tipografi') {
        const typeEntry = entries.find((e) => e.axis === 'type');
        if (pinnedBy.type) return dealValueForAxis(axis, direction);
        if (typeEntry?.value) return String(typeEntry.value);
        return dealValueForAxis(axis, direction);
      }
      if (axis === 'imagery') {
        const heroEntry = entries.find((e) => e.axis === 'hero');
        const momentEntry = entries.find((e) => e.axis === 'moment');
        if (pinnedBy.hero || pinnedBy.moment) return dealValueForAxis(axis, direction);
        if (heroEntry?.value || momentEntry?.value) {
          return `hero ${heroEntry?.value ?? deal.hero?.id ?? '?'}; moment ${momentEntry?.value ?? deal.moment?.id ?? '?'}`;
        }
        return dealValueForAxis(axis, direction);
      }
      return dealValueForAxis(axis, direction)
        || entries.map((e) => String(e?.value ?? '')).filter(Boolean).join(' | ')
        || null;
    };
    const notesFor = (extra = []) => {
      const notes = [`derivasi: ${entries.map((e) => e.axis).join(', ') || '(tidak ada)'}`];
      // Notes entri derivasi (verbatim, kecuali daftar cek benchmark
      // palette-verification yang diringkas jadi satu baris).
      for (const e of entries) {
        if (e.axis === 'palette-verification') {
          notes.push('verifikasi palet lolos: bukan palet katalog mana pun (banding hex); aksen/kanvas jauh dari semua benchmark; kontras ≥4,5; trade-dress guard 0 peringatan');
          continue;
        }
        notes.push(...normNotes(e.notes));
      }
      if (pinnedNote) notes.push(pinnedNote);
      if (catalogNote) notes.push(catalogNote);
      notes.push(...extra);
      return notes;
    };

    if (determining.length > 0) {
      const isStanding = standingEntries.length > 0 && selectedEntries.length === 0;
      const extra = [];
      // Catatan lintas-korpus by design (aturan berdiri LY-S3) ditaruh
      // PALING DEPAN notes — seperti golden fixture — agar pembaca
      // langsung melihat statusnya bukan fallback.
      const lead = [];
      if (standingEntries.length > 0) {
        lead.push('LINTAS-KORPUS BY DESIGN: bukti referensi terpilih tidak cukup — nilai diturunkan dari korpus penuh dengan aturan + ambang yang sama, tetap berstatus sourced karena tiap nilai disepakati ≥2 brand, bukan fallback');
      }
      if (isStanding && !selectedKnown) extra.push('daftar referensi terpilih tidak tercatat di direction.json — klasifikasi sourced di sini bertumpu pada aturan berdiri LY-S3 (≥2 brand), bukan pada bukti terpilih');
      out[axis] = {
        status: 'sourced',
        value: valueFor() || entries.map((e) => String(e?.value ?? '')).filter(Boolean).join(' | ') || `nilai ${axis} (lihat derivation)`,
        rule: combinedRule(entries) || `aturan derivasi ${axis} (lihat derivation)`,
        sources: dedupSources(determining.flatMap((e) => e.principles)),
        notes: [...lead, ...notesFor(extra)],
      };
      continue;
    }
    if (withPrinciples.length > 0) {
      // Bukti ada, tapi semuanya dari korpus (bukan referensi terpilih).
      const extra = ['bukti hanya dari korpus (referensi terpilih tidak membawa bukti sumbu ini) — LY-FALLBACK, aturan + ambang sama, fallback dicatat bukan disembunyikan'];
      if (!selectedKnown) extra.push('daftar referensi terpilih tidak tercatat di direction.json — prinsip yang dikutip dianggap bukti korpus (tidak bisa dibuktikan terpilih)');
      out[axis] = {
        status: 'fallback-corpus',
        value: valueFor() || entries.map((e) => String(e?.value ?? '')).filter(Boolean).join(' | ') || `nilai ${axis} (lihat derivation)`,
        rule: combinedRule(entries) || `aturan derivasi ${axis} (lihat derivation)`,
        sources: dedupSources(withPrinciples.flatMap((e) => e.principles)),
        notes: notesFor(extra),
      };
      continue;
    }
    if (lyAxes.has(axis)) {
      // Hanya entri ly-fallback yang menyebut sumbu ini (tanpa entri
      // pemetaan berprinsip). Sources dipulihkan dari brand yang disebut
      // di notes LY-FALLBACK; bila tidak ada brand yang disebut, sumber
      // menunjuk file korpus (bukan dikosongkan — sources kosong = FAIL).
      const axisNotes = lyNotes.filter((n) => LY_FALLBACK_KEYWORDS.some((kw) => kw.axis === axis && kw.re.test(n)));
      const namedBrands = [...brandVocabulary].filter((b) => axisNotes.some((n) => new RegExp(`\\b${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(n)));
      const sources = namedBrands.length > 0
        ? namedBrands.map((b) => ({ brand: b, source: `design-md/${b}/DESIGN.md`, principle: axisNotes.find((n) => new RegExp(`\\b${b}\\b`, 'i').test(n)) ?? `LY-FALLBACK lintas-korpus untuk ${axis}` }))
        : [{ brand: 'korpus-referensi', source: 'data/reference-learnings/brands.json', principle: axisNotes[0] ?? `LY-FALLBACK lintas-korpus untuk ${axis} (referensi terpilih kosong)` }];
      out[axis] = {
        status: 'fallback-corpus',
        value: valueFor() ?? `LY-FALLBACK lintas-korpus untuk ${axis}`,
        rule: String(lyEntry?.rule ?? 'LY-FALLBACK: tiap sumbu dicari di referensi terpilih dulu; bila kosong, di seluruh korpus dengan aturan + ambang yang sama; fallback dicatat, bukan disembunyikan'),
        sources,
        notes: [`derivasi: ly-fallback (${axisNotes.join(' | ') || 'sumbu disebut di notes LY-FALLBACK'})`, 'bukti hanya dari korpus (referensi terpilih tidak membawa bukti sumbu ini) — LY-FALLBACK, aturan + ambang sama, fallback dicatat bukan disembunyikan'],
      };
      continue;
    }
    if (catalogOptIn && ['komposisi', 'tipografi', 'imagery'].includes(axis)) {
      // Nilai dari katalog (opt-in eksplisit operator). Layout tetap
      // turunan referensi — bila entri layout ada, cabang sourced di atas
      // sudah menang; cabang ini hanya bila sumbu itu tanpa bukti referensi.
      const catalogEntry = (() => {
        if (axis === 'tipografi') {
          const id = deal.typePairing?.id ?? '?';
          return {
            value: `${deal.typePairing?.display ?? '?'} + ${deal.typePairing?.text ?? '?'} (katalog ${id})`,
            rule: 'Katalog opt-in eksplisit (brief.direction.useCatalogDeal / CLI --use-catalog-deal): type pairing dari katalog; layout tetap turunan referensi (deriveLayout)',
            sources: [{ brand: id, source: `catalog:${id}`, principle: `Type pairing katalog ${id}: ${deal.typePairing?.display ?? '?'} + ${deal.typePairing?.text ?? '?'} — pilihan eksplisit operator, bukan derivasi referensi` }],
          };
        }
        if (axis === 'imagery') {
          const heroId = deal.hero?.id ?? '?';
          const momentId = deal.moment?.id ?? '?';
          return {
            value: `hero ${heroId} + moment ${momentId} (katalog)`,
            rule: 'Katalog opt-in eksplisit (brief.direction.useCatalogDeal / CLI --use-catalog-deal): hero + momen dari katalog; layout tetap turunan referensi (deriveLayout)',
            sources: [
              { brand: heroId, source: `catalog:${heroId}`, principle: `Hero katalog ${heroId} — pilihan eksplisit operator, bukan derivasi referensi` },
              { brand: momentId, source: `catalog:${momentId}`, principle: `Momen katalog ${momentId} — pilihan eksplisit operator, bukan derivasi referensi` },
            ],
          };
        }
        const id = deal.palette?.id ?? '?';
        return {
          value: `${dealValueForAxis(axis, direction) ?? 'palet katalog'} (katalog ${id})`,
          rule: 'Katalog opt-in eksplisit (brief.direction.useCatalogDeal / CLI --use-catalog-deal): palet dari katalog; layout tetap turunan referensi (deriveLayout)',
          sources: [{ brand: id, source: `catalog:${id}`, principle: `Palet katalog ${id} — pilihan eksplisit operator, bukan derivasi referensi` }],
        };
      })();
      out[axis] = {
        status: 'default-flagged',
        value: catalogEntry.value,
        rule: catalogEntry.rule,
        sources: catalogEntry.sources,
        notes: ['nilai dari katalog (opt-in eksplisit operator) — gate melaporkan, tidak menggagalkan; design gate tahap 6 tetap menilai hasilnya'],
      };
      continue;
    }
    // Gap: value null, rule null, sources [], notes wajib "reason: ...".
    const reason = entries.length > 0
      ? `entri derivasi ada (${entries.map((e) => e.axis).join(', ')}) tapi tanpa prinsip yang dikutip — tidak ada bukti yang bisa diverifikasi untuk sumbu ${axis}`
      : GAP_REASONS[axis];
    out[axis] = {
      status: 'gap',
      value: null,
      rule: null,
      sources: [],
      notes: [`reason: ${reason}`, ...(GAP_EXTRA_NOTES[axis] ?? [])],
    };
  }
  return out;
}

/**
 * Gate kelengkapan direction (Fase 25, Pekerja C). Aturan ambang
 * (docs/qa/direction-schema.md — definisi formal):
 * - Sumbu inti (komposisi, grid, ritme, tipografi, imagery) masing-masing
 *   WAJIB sourced atau fallback-corpus; gap/default-flagged pada sumbu
 *   inti = FAIL (disebutkan sumbunya).
 * - Sumbu non-inti (anatomi, motion, densitas) boleh berstatus apa pun
 *   ASAL dideklarasikan dengan alasan (gap wajib "reason: ..." di notes).
 * - Sumbu tidak ada di axisCoverage = FAIL.
 * - Katalog opt-in (referenceDerivedDeal.catalogOptIn === true): gate
 *   MELAPORKAN status tapi TIDAK menggagalkan sumbu inti default-flagged
 *   yang bersumber catalog:<id> (pilihan eksplisit operator; design gate
 *   tahap 6 tetap menilai). Rasional: gate menjaga MESIN tidak mengklaim
 *   kekayaan yang tidak dimilikinya; pilihan eksplisit operator bukan
 *   klaim mesin.
 * - axisCoverage yang tercatat HARUS cocok statusnya dengan yang
 *   dihitung ulang dari derivation (coverage basi/tidak cocok = FAIL).
 *   Bila axisCoverage tidak ada di record: dengan requireRecorded=true
 *   (default, dipakai checker) itu FAIL; dengan requireRecorded=false
 *   (dipakai run-pipeline untuk direction reuse lawas) coverage dihitung
 *   dari derivation dan dilaporkan lewat computedFrom:"computed".
 *
 * @returns {{ pass, score, axes, gaps, defaults, catalogOptIn, failures,
 *   catalogExemptions, computedFrom }} — score = jumlah dari 8 sumbu yang
 *   sourced atau fallback-corpus (Kalimas: 8 sejak Fase 27 — dulu 5;
 *   anatomi + densitas sourced, motion fallback-corpus; lihat
 *   docs/qa/deal-shape-v2.md — skor TIDAK boleh berubah diam-diam).
 */
export function evaluateDirectionCompleteness(direction, { requireRecorded = true } = {}) {
  const failures = [];
  const catalogOptIn = direction?.referenceDerivedDeal?.catalogOptIn === true;
  const derivation = direction?.referenceDerivedDeal?.derivation;
  const hasDerivation = Array.isArray(derivation) && derivation.length > 0;
  if (!hasDerivation) {
    failures.push('tidak ada derivation di referenceDerivedDeal — axisCoverage tidak bisa diverifikasi (fail-closed)');
  }
  const expected = hasDerivation ? computeAxisCoverage(direction) : null;
  let axes = null;
  let computedFrom = 'recorded';
  const recorded = direction?.axisCoverage;
  if (recorded && typeof recorded === 'object' && !Array.isArray(recorded)) {
    const missing = DIRECTION_AXES.filter((a) => !(a in recorded));
    if (missing.length > 0) {
      failures.push(`axisCoverage tidak mendeklarasikan sumbu: ${missing.join(', ')} — sumbu yang tidak dideklarasikan = FAIL`);
    }
    for (const a of DIRECTION_AXES) {
      const e = recorded[a];
      if (!e || typeof e !== 'object') continue;
      if (!('status' in e) || !('value' in e) || !('rule' in e) || !('sources' in e) || !('notes' in e)) {
        failures.push(`axisCoverage.${a} tidak lengkap — wajib {status, value, rule, sources, notes}`);
        continue;
      }
      if (e.status === 'gap') {
        if (e.value !== null || e.rule !== null || (Array.isArray(e.sources) && e.sources.length > 0)) {
          failures.push(`axisCoverage.${a} berstatus gap tapi value/rule/sources tidak kosong — gap wajib value null, rule null, sources []`);
        }
        if (!Array.isArray(e.notes) || !e.notes.some((n) => typeof n === 'string' && n.startsWith('reason: '))) {
          failures.push(`sumbu ${a} berstatus gap tanpa reason di notes — gap wajib dideklarasikan dengan alasan ("reason: ...")`);
        }
      }
      if ((e.status === 'sourced' || e.status === 'fallback-corpus') && (!Array.isArray(e.sources) || e.sources.length === 0)) {
        failures.push(`axisCoverage.${a} berstatus ${e.status} tapi sources kosong — provenance wajib non-empty`);
      }
      if (expected && e.status !== expected[a]?.status) {
        failures.push(`axisCoverage.${a} tercatat "${e.status}" tapi derivasi menghitung "${expected[a]?.status}" — coverage basi/tidak cocok dengan derivation`);
      }
    }
    axes = recorded;
  } else if (requireRecorded) {
    failures.push('axisCoverage tidak ada di direction.json — direction belum membawa emisi kelengkapan (direction.mjs Fase 25)');
    axes = expected;
    computedFrom = 'computed';
  } else {
    // Dipakai run-pipeline untuk direction reuse lawas: coverage dihitung
    // dari derivation yang ada di file itu (deterministik, bukan karangan)
    // — bukan FAIL, tapi dilaporkan lewat computedFrom:"computed" agar
    // pemanggil menuliskannya ke salinan direction dan mencatatnya.
    axes = expected;
    computedFrom = 'computed';
  }
  const gaps = [];
  const defaults = [];
  const catalogExemptions = [];
  if (axes) {
    for (const a of DIRECTION_AXES) {
      const e = axes[a];
      if (!e || typeof e !== 'object') continue;
      if (e.status === 'gap') gaps.push(a);
      if (e.status === 'default-flagged') defaults.push(a);
    }
    for (const a of CORE_DIRECTION_AXES) {
      const e = axes[a];
      if (!e || typeof e !== 'object') {
        if (axes && !(a in axes)) failures.push(`sumbu inti ${a} tidak ada di axisCoverage — sumbu yang tidak dideklarasikan = FAIL`);
        continue;
      }
      if (e.status === 'sourced' || e.status === 'fallback-corpus') continue;
      if (e.status === 'default-flagged' && catalogOptIn
        && Array.isArray(e.sources) && e.sources.length > 0
        && e.sources.every((s) => /^catalog:/.test(String(s?.source ?? '')))) {
        catalogExemptions.push(a);
        continue;
      }
      failures.push(`sumbu inti ${a} berstatus ${e.status} — wajib sourced atau fallback-corpus`);
    }
  }
  const score = axes
    ? DIRECTION_AXES.filter((a) => ['sourced', 'fallback-corpus'].includes(axes[a]?.status)).length
    : 0;
  return {
    pass: failures.length === 0,
    score,
    axes: axes ?? {},
    gaps,
    defaults,
    catalogOptIn,
    failures,
    catalogExemptions,
    computedFrom,
  };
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
    else if (a === '--use-catalog-deal') opts.useCatalogDeal = true;
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/direction.mjs <brief.json|visual-contract.json> [--history <file>] [--catalogs <file>] [--out <dir>] [--record] [--kind <kind>] [--seed <n>] [--pin-palette <id>] [--pin-hero <id>] [--pin-type <id>] [--pin-moment <id>] [--use-catalog-deal]');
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
  // Fase 26: pool tambang (data/direction-axes.json) sebagai tier bukti
  // ketiga derivasi deal (lihat docs/qa/direction-wiring.md). File rusak
  // -> jalan tanpa pool (perilaku lama) dengan peringatan; file tidak ada
  // -> jalan tanpa pool, diam-diam (pool opsional, bukan wajib).
  const axesPath = join(REPO, 'data', 'direction-axes.json');
  if (existsSync(axesPath)) {
    try {
      opts.directionAxes = loadJson(axesPath);
    } catch (e) {
      console.error(`PERINGATAN: data/direction-axes.json tidak bisa dibaca (${e.message}) — derivasi jalan tanpa tier pool (perilaku lama)`);
    }
  }
  // Fase 24 (D15): deal turunan referensi adalah DEFAULT. Katalog hanya
  // bila brief/operator memintanya eksplisit
  // (brief.direction.useCatalogDeal === true, atau CLI --use-catalog-deal).
  // Flag lama brief.direction.deriveFromReferences === true tetap diterima
  // (tidak lagi mengubah apa pun — derivasi sudah default; dipertahankan
  // agar brief lama tidak gagal parse).
  // Kontrak tidak membawa flag ini — deal kontrak default-nya derivasi
  // (dengan axis yang dipatok kontrak menimpa hasil derivasi).
  opts.useCatalogDeal = opts.useCatalogDeal === true || input?.direction?.useCatalogDeal === true;
  opts.deriveFromReferences = input?.direction?.deriveFromReferences === true;
  if (!opts.useCatalogDeal && opts.benchmarkPalettes.length === 0) {
    console.error('DIRECTION FAIL: deal turunan referensi (jalur default) diminta tapi tidak satu pun palet benchmark bisa dimuat — verifikasi "bukan benchmark" akan vakum.');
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
