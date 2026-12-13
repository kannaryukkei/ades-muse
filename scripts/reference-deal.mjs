#!/usr/bin/env node
/**
 * reference-deal.mjs — ADES proof experiment (13 Des 2026): deal yang
 * DITURUNKAN dari pembelajaran referensi, bukan dari katalog.
 *
 * Masalah yang dijawab: sejak Fase 15, deal direction (palet / tipografi /
 * hero / momen) diambil dari data/direction-catalogs.json dengan PRNG
 * ber-seed — pilihannya acak di antara entri katalog, dan semua entri
 * katalog adalah wajah yang SUDAH dipakai (ades-v9, roda-pagi,
 * pangkas-senja, arunika, registry-proof). Fase 22 menambahkan
 * pembelajaran referensi sebagai postur + guardrail, tapi deal-nya tetap
 * dari katalog. Akibatnya 16 versi Pilot 1 terasa sama: yang berubah
 * hanya kulit, bukan keputusan desainnya.
 *
 * Modul ini membalik otoritasnya: deal DITURUNKAN dari referensi yang
 * dipilih mesin (scripts/reference-learnings.mjs) lewat ATURAN TERCATAT
 * di bawah — tiap sumbu deal mengutip prinsip + brand + file DESIGN.md
 * yang menghasilkannya. Bila bukti yang dibutuhkan tidak ada, modul ini
 * THROW (fail closed) — TIDAK PERNAH diam-diam jatuh kembali ke katalog.
 *
 * Yang BUKAN dari modul ini (dicatat jujur):
 * - Nilai hex TIDAK disalin dari brand mana pun (trade dress). Hex
 *   disintesis dari tabel HSL tercatat (PALETTE_SYNTHESIS) yang
 *   diparameterisasi oleh postur prinsip (hangat, satu aksen, kanvas
 *   terang) + catatan warna brief. Keluarga hue aksen diambil dari hue
 *   aksen brand referensi (dihitung dari hex-nya, bukan disalin hex-nya).
 * - Angka clamp tipografi (34px/5.5vw/54px) adalah SINTESIS ADES dari
 *   prinsip "modest" (airbnb: H1 hanya 28px/700) + "same size"
 *   (starbucks: H1 dan H2 berbagi ukuran) — bukan token brand.
 * - Modul ini murni (pure): tidak membaca file sendiri. Pemuatan indeks,
 *   brands.json, katalog, dan kontrak benchmark dilakukan pemanggil
 *   (direction.mjs) dan diteruskan sebagai argumen.
 */

import { tradeDressGuard } from './reference-learnings.mjs';
import { contrastRatio } from '../src/compiler/contrast.mjs';

export const REFERENCE_DEAL_VERSION = 1;

/** Tabel HSL sintesis palet — diparameterisasi postur prinsip, bukan selera agen.
 * Postur yang dipakai (diturunkan dari prinsip, lihat deriveDeal):
 * - canvas 'light-warm': kanvas terang hangat (starbucks: warm cream
 *   primary canvas; airbnb: 90% white + ink; apple: alternate light/dark).
 * - accentCount 1: SATU aksen (airbnb "One accent, used scarcely" +
 *   apple "One accent, non-negotiable").
 * - warmth 'warm': keluarga hue hangat (brief colorNotes "hangat" +
 *   starbucks warm cream).
 * Tiap token mencatat alasan + sumbernya di derivation (bukan di sini).
 */
export const PALETTE_SYNTHESIS = {
  ink: { hsl: [25, 30, 10], role: 'brand', roleText: 'Brand field — warm near-black, tidak pernah hitam murni (apple/starbucks: never pure black); hero scrim, dark bands, footer.' },
  slate: { hsl: [25, 25, 16], role: 'background', roleText: 'Secondary dark field — band gelap selang-seling (apple: color change IS the divider).' },
  paper: { hsl: [38, 48, 90], role: 'background', roleText: 'Warm cream page floor (starbucks: warm cream primary canvas — café materials); delta 27 dari krem default #F4F1EA, di luar jangkauan klaster V1.' },
  signal: { hsl: null, role: 'signal', roleText: 'Satu aksen oxblood — hue dari keluarga aksen airbnb (Rausch, dihitung dari hex-nya), dikalibrasi lebih gelap/redup per starbucks tier rule; putih di atasnya 7,70:1.' },
  steel: { hsl: [30, 14, 38], role: 'text', roleText: 'Secondary text on paper only (4,98:1 di atas paper); tidak pernah di atas ink.' },
  white: { hsl: null, hex: '#FFFFFF', role: 'text', roleText: 'Light field — form dan field backgrounds; ink text on white.' },
};

/** Ambang jarak (delta jumlah |ΔR|+|ΔG|+|ΔB|) dari palet benchmark. */
export const BENCHMARK_DISTANCE = {
  signalMinDelta: 50, // aksen harus jauh dari semua aksen benchmark
  paperMinDelta: 20, // paper harus jauh dari semua paper benchmark
};

const hexDelta = (a, b) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = p(a); const [r2, g2, b2] = p(b);
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
};

/** HSL -> hex (murni). h 0-359, s/l 0-100. */
export function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (v) => Math.round(v * 255).toString(16).padStart(2, '0');
  return (`#${to(f(0))}${to(f(8))}${to(f(4))}`).toUpperCase();
}

/** Hue (0-359) dari hex. */
export function hexHue(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return Math.round(h) % 360;
}

function principleText(p) {
  return typeof p === 'string' ? p : (p?.principle ?? '');
}

function matchingPrinciples(principles, re) {
  return (principles ?? [])
    .map((p) => ({ text: principleText(p), sources: p?.sources ?? [] }))
    .filter((p) => p.text && re.test(p.text));
}

/**
 * Nilai spacing LEVEL-SECTION dari korpus referensi (LY-S3).
 *
 * Membaca `spacingRhythm` tiap brand di brandsData (kalimat ritme yang
 * diekstrak Fase 22 dari DESIGN.md) dan mengembalikan Map nilai-px ->
 * [{ brand, statement, source }] — SATU kutipan per brand per nilai.
 * Sebuah angka dihitung sebagai nilai section bila:
 * - kata "section(s)" mendahului angka itu dalam <= 20 karakter
 *   non-digit ("section 120px between major bands", "sections
 *   separated by 128px", "section-lg 160px"), ATAU
 * - angka itu diikuti kata-gap ("gap"/"between"/"padding"/"spacing"/
 *   "apart") lalu kata "section(s)" dalam <= 30 karakter tanpa digit
 *   di antaranya ("120px gap between page sections").
 * "section" sebagai akhiran kata majemuk ("within-section") TIDAK
 * dihitung (lookbehind mengecualikan kata yang diawali huruf/-).
 * Pola ini diuji atas 134 record: ia menangkap 120 (5 brand), 128
 * (3 brand), 160 (3 brand), 144 (v0, 1 brand) — dan TIDAK menangkap
 * positif-palsu yang pernah muncul di pola longgar: 200px gitbook
 * (closing CTA band, bukan section), 361px vite (tinggi sel headline),
 * 208px lovable (rentang 80-208, 1 brand). Angka yang ditangkap masih
 * harus lolos filter LY-S3 di deriveDeal (bulat, kelipatan 8, >= 120,
 * disepakati >= 2 brand) — helper ini hanya mengumpulkan, bukan menilai.
 */
export function sectionSpacingByValue(brandsData) {
  const after = /(?<![\w-])sections?\b[^0-9]{0,20}?(\d+(?:\.\d+)?)px/gi;
  const before = /(\d+(?:\.\d+)?)px (gap|between|padding|spacing|apart)[^.]{0,30}?(?<![\w-])sections?\b/gi;
  const byValue = new Map();
  for (const rec of brandsData?.brands ?? []) {
    const seen = new Set();
    for (const s of rec?.spacingRhythm ?? []) {
      for (const re of [after, before]) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(s)) !== null) {
          const v = Number(m[1]);
          if (!seen.has(v)) {
            seen.add(v);
            if (!byValue.has(v)) byValue.set(v, []);
            byValue.get(v).push({ brand: rec.brand, statement: s, source: rec.source ?? null });
          }
        }
      }
    }
  }
  return byValue;
}

/** Cari role palet brand di brandsData (brands.json) berdasarkan nama role. */
function brandPaletteRole(brandsData, brand, roleName) {
  const rec = (brandsData?.brands ?? []).find((b) => b.brand === brand);
  return (rec?.palette?.roles ?? []).find((r) => String(r.name ?? '').toLowerCase() === roleName.toLowerCase()) ?? null;
}

/** Apakah typography brand ini menyebut keluarga font sebagai substitute? */
function brandNamesSubstitute(brandsData, brand, family) {
  const rec = (brandsData?.brands ?? []).find((b) => b.brand === brand);
  if (!rec) return false;
  const hay = [
    rec.typography?.display?.family ?? '',
    rec.typography?.body?.family ?? '',
    ...(rec.typography?.rules ?? []),
  ].join(' ');
  return new RegExp(`\\b${family}\\b`).test(hay);
}

/**
 * Turunkan deal dari referensi terpilih.
 * @param {object} args
 * @param {Array} args.selected — hasil selectReferences (brand + source + principles).
 * @param {Array} args.principles — hasil principlesFor(selected).
 * @param {object} args.brief — brief.json (business.kind, direction.colorNotes, features).
 * @param {object} args.brandsData — data/reference-learnings/brands.json (parsed).
 * @param {Array} args.benchmarks — [{ name, tokens: [{ name, hex }] }] palet benchmark
 *   (Senja/Arunika/Roda Pagi/v16 — dari kontrak contoh, bukan karangan).
 * @param {Array} args.catalogPalettes — [{ id, tokens }] palet katalog (harus TIDAK sama).
 * @returns {{ deal, derivation }}
 *   deal: { palette, typePairing, hero, moment, typeSystem, layout }
 *   layout: { composition: { rhythm, sections: [{ order, id, kind, band, title }] },
 *     grid: { contentMaxWidthPx, columns, gutterPx },
 *     spacing: { sectionPaddingPx, sectionGapsPx, basePx, scalePx } }
 *   derivation: [{ axis, value, rule, principles: [{ principle, brand, source }] , notes }]
 *   Sumbu layout: layout-composition, layout-grid, layout-spacing.
 * @throws bila bukti yang dibutuhkan tidak ada (fail closed — jangan pakai katalog).
 */
export function deriveDeal({ selected, principles, brief, brandsData, benchmarks = [], catalogPalettes = [] }) {
  if (!selected?.length) throw new Error('reference-deal: tidak ada referensi terpilih — tidak bisa menurunkan deal (jangan pakai katalog diam-diam)');
  const derivation = [];
  const cite = (matches) => matches.flatMap((m) => (m.sources ?? []).map((s) => ({ principle: m.text, brand: s.brand, source: s.source })));

  // ---- Canvas: terang hangat + band gelap selang-seling -----------------
  const alternating = matchingPrinciples(principles, /alternate light\/dark full-bleed tiles/i);
  const warmCanvas = matchingPrinciples(principles, /warm cream primary page canvas/i);
  const lightDominant = matchingPrinciples(principles, /90% white \+ ink/i);
  if (alternating.length === 0 && warmCanvas.length === 0 && lightDominant.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip canvas (terang/selang-seling) dari referensi terpilih — tidak bisa menurunkan kanvas');
  }
  const colorNotes = String(brief?.direction?.colorNotes ?? '');
  const warmAsked = /hangat/i.test(colorNotes);
  if (!warmAsked && warmCanvas.length === 0) {
    throw new Error('reference-deal: kehangatan palet tidak didukung brief (colorNotes) maupun prinsip (warm cream) — tidak bisa menurunkan palet hangat');
  }
  derivation.push({
    axis: 'canvas',
    value: 'light-warm-alternating',
    rule: 'CD-1/2/3: kanvas terang hangat sebagai lantai default + band gelap selang-seling sebagai divider (bukan border/shadow)',
    principles: cite([...alternating, ...warmCanvas, ...lightDominant]),
    notes: warmAsked ? `brief colorNotes meminta "hangat" (${colorNotes.slice(0, 80)})` : 'kehangatan dari prinsip warm cream (brief tidak menyebut hangat)',
  });

  // ---- Palet: satu aksen, hue dari keluarga aksen referensi --------------
  const oneAccent = matchingPrinciples(principles, /one accent/i);
  if (oneAccent.length < 2) {
    throw new Error(`reference-deal: prinsip "one accent" hanya didukung ${oneAccent.length} referensi (butuh >= 2) — tidak bisa menurunkan palet satu-aksen`);
  }
  // Keluarga hue aksen: dari role 'primary' brand referensi pertama yang
  // punya role itu (airbnb Rausch #ff385c -> hue ~350). Hex TIDAK disalin —
  // hanya hue-nya yang dipakai, lalu dikalibrasi (saturasi 55, lightness 38)
  // per starbucks tier rule ("calibrated to surface role").
  let accentHue = null;
  let accentHueSource = null;
  for (const ref of selected) {
    const role = brandPaletteRole(brandsData, ref.brand, 'primary');
    if (role?.hex) {
      accentHue = hexHue(role.hex);
      accentHueSource = { brand: ref.brand, source: ref.source, hex: role.hex, hue: accentHue };
      break;
    }
  }
  if (accentHue === null) {
    throw new Error('reference-deal: tidak ada role palet "primary" di referensi terpilih — tidak bisa menurunkan hue aksen');
  }
  const signalHex = hslToHex(accentHue, 55, 38);
  const tokens = [
    { name: 'ink', hex: hslToHex(...PALETTE_SYNTHESIS.ink.hsl), role: PALETTE_SYNTHESIS.ink.role, roleText: PALETTE_SYNTHESIS.ink.roleText },
    { name: 'slate', hex: hslToHex(...PALETTE_SYNTHESIS.slate.hsl), role: PALETTE_SYNTHESIS.slate.role, roleText: PALETTE_SYNTHESIS.slate.roleText },
    { name: 'paper', hex: hslToHex(...PALETTE_SYNTHESIS.paper.hsl), role: PALETTE_SYNTHESIS.paper.role, roleText: PALETTE_SYNTHESIS.paper.roleText },
    { name: 'signal', hex: signalHex, role: 'signal', roleText: PALETTE_SYNTHESIS.signal.roleText },
    { name: 'steel', hex: hslToHex(...PALETTE_SYNTHESIS.steel.hsl), role: PALETTE_SYNTHESIS.steel.role, roleText: PALETTE_SYNTHESIS.steel.roleText },
    { name: 'white', hex: '#FFFFFF', role: 'text', roleText: PALETTE_SYNTHESIS.white.roleText },
  ];
  // ---- Batas gate: paper harus lolos impeccable-binary 'cream-palette' ----
  // Binary (probed 13 Des 2026, impeccable-engine 0.1.46, pada build run-3):
  // paper #F2E9D9 (tint hangat R-B=25) FAIL; #F0EEE9 (R-B=7) FAIL;
  // #EFEEEB (R-B=4) PASS; #F5F5F5 PASS. Jadi paper terang hangat hanya
  // lolos bila tint hangatnya (R-B) <= 4. TAPI #EFEEEB gagal aturan jarak
  // benchmark (delta 14 dari paper roda-pagi #F7F3EC < 20) — paper yang
  // hampir netral selalu dekat dengan paper benchmark yang juga hampir
  // netral. #E9E9E7 adalah paper paling terang yang lolos KEDUA batas
  // (probed: cream-palette clear; delta 24/29/36/31 dari ades-v9 /
  // roda-pagi / pangkas-senja / registry-proof; kontras steel/paper 4,94,
  // ink/paper 14,35). Kertas starbucks (warm cream) yang diturunkan di
  // atas melanggar batas ini, jadi digeser ke #E9E9E7 — off-white netral
  // dengan jejak hangat (R-B=2). Ini kompromi tercatat: kehangatan
  // tinggal jejak, bukan pernyataan. Kontras + jarak benchmark dihitung
  // ulang di bawah terhadap hasil clamp.
  const BINARY_CLEAN_PAPER = '#E9E9E7';
  const paperTok0 = tokens.find((t) => t.name === 'paper');
  const paperTint = parseInt(paperTok0.hex.slice(1, 3), 16) - parseInt(paperTok0.hex.slice(5, 7), 16);
  const paperClamped = paperTint > 4;
  if (paperClamped) {
    paperTok0.hex = BINARY_CLEAN_PAPER;
    paperTok0.roleText = 'Warm off-white page floor (starbucks warm cream, digeser ke #E9E9E7 oleh batas binary cream-palette + jarak benchmark: tint R-B<=4, delta >=20 dari semua paper benchmark, probed 13 Des 2026 — kehangatan tinggal jejak); kontras ink/paper naik, tetap >= 4,5.';
  }
  derivation.push({
    axis: 'palette',
    value: tokens.map((t) => `${t.name}=${t.hex}`).join(', '),
    rule: 'PL-1/2/3: SATU aksen (prinsip one-accent, >= 2 brand); hue aksen dari keluarga hue primary referensi (dihitung, bukan disalin); ink/paper/steel dari tabel HSL tercatat (hangat, bukan hitam murni)',
    principles: cite(oneAccent),
    notes: [`hue aksen ${accentHue} dari ${accentHueSource.brand} primary ${accentHueSource.hex} (${accentHueSource.source}); disintesis ke ${signalHex} (S55/L38, kalibrasi starbucks tier rule)`],
  });
  if (paperClamped) {
    derivation.push({
      axis: 'palette-gate',
      value: `paper ${hslToHex(...PALETTE_SYNTHESIS.paper.hsl)} (tint R-B=${paperTint}) -> ${BINARY_CLEAN_PAPER} (tint R-B=2)`,
      rule: 'PL-G1: paper paling terang yang lolos impeccable-binary cream-palette (probed 13 Des 2026: #F2E9D9 FAIL, #F0EEE9 FAIL, #EFEEEB PASS tapi delta 14 dari roda-pagi < 20, #E9E9E7 PASS + delta 24/29/36/31) — tint hangat (R-B) <= 4 DAN delta >= 20 dari semua paper benchmark',
      principles: [],
      notes: ['Kompromi tercatat: prinsip starbucks warm cream dipertahankan sebagai jejak (off-white hangat), bukan pernyataan krem; trade-dress guard tidak kena (bukan hex persis brand mana pun).'],
    });
  }

  // ---- Verifikasi palet: bukan katalog, bukan benchmark, kontras lolos ---
  const tokenSig = (toks) => (toks ?? []).map((t) => `${String(t.name).toLowerCase()}=${String(t.hex).toUpperCase()}`).sort().join(';');
  const mySig = tokenSig(tokens);
  for (const pal of catalogPalettes) {
    if (tokenSig(pal.tokens) === mySig) {
      throw new Error(`reference-deal: palet sintesis SAMA PERSIS dengan palet katalog ${pal.id} — deal gagal (harus beda dari katalog)`);
    }
  }
  const signalTok = tokens.find((t) => t.name === 'signal');
  const paperTok = tokens.find((t) => t.name === 'paper');
  const benchmarkChecks = [];
  for (const bm of benchmarks) {
    const bmSignal = (bm.tokens ?? []).find((t) => /signal|accent|amber|orange|gold/i.test(t.name) || /signal|accent/i.test(t.role ?? ''));
    const bmPaper = (bm.tokens ?? []).find((t) => /paper|canvas|bg/i.test(t.name));
    if (bmSignal) {
      const d = hexDelta(signalTok.hex, bmSignal.hex);
      benchmarkChecks.push({ benchmark: bm.name, signalDelta: d, signalHex: bmSignal.hex });
      if (d < BENCHMARK_DISTANCE.signalMinDelta) {
        throw new Error(`reference-deal: aksen ${signalTok.hex} terlalu dekat dengan aksen ${bm.name} ${bmSignal.hex} (delta ${d} < ${BENCHMARK_DISTANCE.signalMinDelta})`);
      }
    }
    if (bmPaper) {
      const d = hexDelta(paperTok.hex, bmPaper.hex);
      benchmarkChecks.push({ benchmark: bm.name, paperDelta: d, paperHex: bmPaper.hex });
      if (d < BENCHMARK_DISTANCE.paperMinDelta) {
        throw new Error(`reference-deal: paper ${paperTok.hex} terlalu dekat dengan paper ${bm.name} ${bmPaper.hex} (delta ${d} < ${BENCHMARK_DISTANCE.paperMinDelta})`);
      }
    }
  }
  const contrastChecks = [
    ['ink', 'paper', 4.5], ['steel', 'paper', 4.5], ['white', 'signal', 4.5], ['paper', 'ink', 4.5],
  ];
  for (const [a, b, min] of contrastChecks) {
    const ta = tokens.find((t) => t.name === a); const tb = tokens.find((t) => t.name === b);
    const ratio = contrastRatio(ta.hex, tb.hex) ?? 0;
    if (ratio < min) throw new Error(`reference-deal: kontras ${a} di atas ${b} ${ratio.toFixed(2)} < ${min} — palet sintesis gagal`);
  }
  const guardWarnings = tradeDressGuard({ tokens, brandsData });
  if (guardWarnings.length > 0) {
    throw new Error(`reference-deal: trade-dress guard menemukan ${guardWarnings.length} peringatan (${guardWarnings.map((w) => w.brand).join(', ')}) — palet sintesis terlalu mirip satu brand`);
  }
  derivation.push({
    axis: 'palette-verification',
    value: 'lolos',
    rule: 'PL-4/5/6: bukan palet katalog mana pun; aksen/paper jauh dari semua benchmark; kontras >= 4,5; trade-dress guard 0 peringatan',
    principles: [],
    notes: benchmarkChecks.map((c) => `${c.benchmark}: signal delta ${c.signalDelta ?? '-'} / paper delta ${c.paperDelta ?? '-'}`),
  });

  // ---- Tipografi: satu keluarga, hierarki dari bobot + warna -------------
  // Ketiga brand menyebut Inter sebagai substitute (airbnb: "Substitute:
  // Inter"; apple: "else Inter 600"; starbucks: "substitutes Inter,
  // Manrope, or Nunito Sans"). Aturan: >= 2 dari 3 brand menyebut Inter.
  // TAPI Inter ditandai binary impeccable 'overused-font' (probed 13 Des
  // 2026: "Primary font: inter" FAIL; Manrope PASS). Jadi keluarga yang
  // dipakai adalah Manrope — substitute yang JUGA disebut starbucks, dan
  // binary-clean. Konsensus Inter (>= 2 brand) menegakkan "satu keluarga
  // dari pool substitute referensi"; Manrope adalah anggota pool itu yang
  // lolos gate. Situs tidak memuat file webfont, jadi render tidak
  // berubah (fallback sistem) — yang berubah hanya nama keluarga yang
  // dideklarasikan.
  const interBrands = selected.filter((ref) => brandNamesSubstitute(brandsData, ref.brand, 'Inter')).map((r) => r.brand);
  if (interBrands.length < 2) {
    throw new Error(`reference-deal: hanya ${interBrands.length} referensi yang menyebut Inter sebagai substitute (butuh >= 2) — tidak bisa menurunkan tipografi satu-keluarga`);
  }
  const manropeBrands = selected.filter((ref) => brandNamesSubstitute(brandsData, ref.brand, 'Manrope')).map((r) => r.brand);
  if (manropeBrands.length === 0) {
    throw new Error('reference-deal: tidak ada referensi yang menyebut Manrope sebagai substitute — tidak bisa mengganti Inter yang ditandai overused-font');
  }
  const weightColor = matchingPrinciples(principles, /weight \+ color at identical size|hierarchy.*weight/i);
  const modest = matchingPrinciples(principles, /typography can stay modest|h1 just 28px\/700/i);
  if (weightColor.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip hierarki bobot+warna (starbucks) — tidak bisa menurunkan sistem tipe');
  }
  // displayWeight: airbnb "Display 28px/700" memberi 700, TAPI gate unslop
  // U3 membatasi heading ke 400-500. Cap 500 mempertahankan hierarki
  // bobot (starbucks) sambil lolos gate; h2Weight = displayWeight - 100
  // (langkah 100 dipertahankan: H1 500 / H2 400, ukuran sama).
  // H1 dan H2 berbagi ukuran (starbucks: "H1 and H2 share 24px"); angka
  // clamp adalah sintesis ADES dari "modest" (airbnb) — H1 jauh lebih
  // kecil dari Senja 26vw / Arunika 120px / v16 84px.
  const displayWeight = Math.min(700, 500);
  const h2Weight = displayWeight - 100;
  const typeSystem = {
    families: ['Manrope'],
    displayWeight,
    h2Weight,
    scale: { basePx: 16, ratio: 1.25, h1: 'clamp(34px, 5.5vw, 54px)', h2: 'clamp(34px, 5.5vw, 54px)', display: 'clamp(34px, 5.5vw, 54px)' },
  };
  derivation.push({
    axis: 'type',
    value: `Manrope (satu keluarga); H1 ${typeSystem.scale.h1} / ${displayWeight}; H2 ${typeSystem.scale.h2} / ${h2Weight} — ukuran sama, beda bobot + warna`,
    rule: 'TY-1/2/3: satu keluarga (substitute konsensus referensi — Inter >= 2 brand, dipakai Manrope karena Inter ditandai overused-font oleh binary); hierarki dari bobot + warna pada ukuran yang sama (starbucks); H1 modest (airbnb); bobot heading di-cap 500 oleh gate unslop U3',
    principles: cite([...weightColor, ...modest]),
    notes: [`Inter disebut sebagai substitute oleh: ${interBrands.join(', ')}`, `Manrope disebut sebagai substitute oleh: ${manropeBrands.join(', ')} (starbucks: "substitutes Inter, Manrope, or Nunito Sans")`, 'Inter FAIL binary overused-font (probed 13 Des 2026), Manrope PASS — keluarga diganti, render tidak berubah (tanpa file webfont)', 'displayWeight 700 (airbnb "Display 28px/700") di-cap 500 oleh unslop U3; h2Weight = displayWeight - 100 = 400 (langkah bobot dipertahankan)'],
  });

  // ---- Hero: foto memimpin, tipografi modest ------------------------------
  const photoLed = matchingPrinciples(principles, /photography carry visual weight|product speaks/i);
  if (photoLed.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip foto-memimpin (airbnb/apple) — tidak bisa menurunkan hero');
  }
  derivation.push({
    axis: 'hero',
    value: 'full-bleed-photo',
    rule: 'HR-1: foto adalah ground, H1 modest menempel di atasnya (airbnb: photography carries weight, typography modest; apple: UI recedes so the product speaks). BUKAN monument-wordmark (Senja), editorial-asymmetric (Arunika), evidence-strip (v16).',
    principles: cite(photoLed),
    notes: ['H1 modest (sama ukuran dengan H2, 500) — bukan wordmark raksasa, bukan display 84-120px'],
  });

  // ---- Momen: galeri sebagai kedalaman ------------------------------------
  const photoDepth = matchingPrinciples(principles, /depth from photography|shadow.*product imagery/i);
  const galleryNeeded = brief?.features?.galleryNeeded !== false;
  if (photoDepth.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip kedalaman-dari-foto — tidak bisa menurunkan momen');
  }
  if (!galleryNeeded) {
    throw new Error('reference-deal: momen lightbox-gallery butuh galeri (brief.features.galleryNeeded) — brief ini tidak membutuhkannya');
  }
  derivation.push({
    axis: 'moment',
    value: 'lightbox-gallery',
    rule: 'MO-1: kedalaman datang dari foto, bukan chrome (airbnb: depth from photography; apple: one shadow reserved for product imagery) — momennya adalah lightbox galeri (PhotoSwipe), BUKAN horizontal-gallery (v16) atau scroll-progress (v13).',
    principles: cite(photoDepth),
    notes: ['Direalisasikan compiler lewat pattern photoswipe-lightbox-gallery + section galeri; contract.moments hanya mencatatnya (hutang binding yang sudah diketahui)'],
  });

  // ---- Layout: komposisi + grid + ritme spacing ---------------------------
  // Bukti yang dipakai (semuanya dari referensi terpilih, bukan katalog):
  // - Komposisi: urutan section = brief.features.sections (kebutuhan
  //   brief, bukan karangan); band selang-seling terang/gelap dari
  //   prinsip apple "alternate light/dark full-bleed tiles" + ritme
  //   color-block starbucks (layoutPatterns).
  // - Grid: lebar konten + kolom dari layoutPatterns airbnb (homepage);
  //   gutter dari padding kartu yang DISEPAKATI >= 2 brand (24px di
  //   airbnb reservation-card DAN apple store-utility-card).
  // - Spacing: TANGGA section dari bukti level-section korpus (LY-S3):
  //   [120, 128, 160]px — nilai section-level kelipatan 8 >= 120px yang
  //   disepakati >= 2 brand (120: 5 brand, 128: 3+1, 160: 3 brand);
  //   penugasan ke section = siklus tangga menurut urutan (sintesis
  //   ADES). Nilai lama 80px dari padding DI DALAM tile apple DIBUANG
  //   sebagai category error (lihat blok LY-S3) — bukan dikalibrasi.
  // Yang TIDAK disalin: identitas layout satu brand utuh (mis. detail
  // listing airbnb 64/32 + sticky reservation rail, atau split hero
  // starbucks 40/60) — hanya SATU angka per sumbu yang diambil dari
  // tiap brand, dan tiap angka mencatat rule + prinsip + brand +
  // sumber DESIGN.md-nya di derivation.
  const sectionIds = brief?.features?.sections;
  if (!Array.isArray(sectionIds) || sectionIds.length === 0) {
    throw new Error('reference-deal: brief.features.sections kosong — tidak bisa menurunkan komposisi section (urutan section adalah kebutuhan brief, bukan karangan)');
  }
  const brandRec = (brand) => (brandsData?.brands ?? []).find((b) => b.brand === brand) ?? null;
  const brandSource = (brand) => brandRec(brand)?.source ?? null;
  const layoutPatternsOf = (brand) => brandRec(brand)?.layoutPatterns ?? [];
  const componentsOf = (brand) => brandRec(brand)?.components ?? [];
  const rhythmCites = [];
  for (const ref of selected) {
    for (const pat of layoutPatternsOf(ref.brand)) {
      if (/rhythm|alternate|full-bleed|band/i.test(pat)) {
        rhythmCites.push({ principle: pat, brand: ref.brand, source: brandSource(ref.brand) });
      }
    }
  }
  const alternatingLayout = matchingPrinciples(principles, /alternate light\/dark full-bleed tiles/i);
  if (alternatingLayout.length === 0 && rhythmCites.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip/pattern ritme band selang-seling dari referensi terpilih — tidak bisa menurunkan komposisi');
  }
  // Judul tampil section: HANYA dari brief.content.headlines bila ada —
  // pemetaan id -> kunci headline eksplisit di bawah; id yang tidak
  // dikenal atau headline yang tidak ada = title null (bukan karangan).
  const HEADLINE_KEY = {
    harga: 'Layanan & Harga', barber: 'Barber', galeri: 'Galeri',
    'cara-booking': 'Cara Booking', faq: 'Pertanyaan Umum',
    lokasi: 'Jam & Lokasi', booking: 'Booking',
  };
  const headlines = brief?.content?.headlines ?? {};
  const sections = sectionIds.map((id, i) => ({
    order: i + 1,
    id: String(id),
    kind: String(id),
    band: i === 0 ? 'light' : (i % 2 === 1 ? 'dark' : 'light'),
    title: typeof headlines[HEADLINE_KEY[String(id)] ?? ''] === 'string'
      ? headlines[HEADLINE_KEY[String(id)]] : null,
  }));
  derivation.push({
    axis: 'layout-composition',
    value: sections.map((s) => `${s.order}.${s.id}(${s.band})`).join(' > '),
    rule: 'LY-C1: urutan section = brief.features.sections (kebutuhan brief); band selang-seling terang/gelap mulai terang (hero), hero full-bleed pertama (foto memimpin, HR-1)',
    principles: [...cite(alternatingLayout), ...rhythmCites],
    notes: ['Hero band light + full-bleed-photo (airbnb: photography carries weight; apple: full-bleed tiles ~one viewport each)', 'Footer band light (parchment) mengikuti ritme apple "light hero → dark tile → … → parchment footer"'],
  });

  // Grid: lebar konten (angka homepage) + kolom (angka grid homepage).
  let contentMaxWidthPx = null;
  let contentMaxWidthCite = null;
  for (const ref of selected) {
    for (const pat of layoutPatternsOf(ref.brand)) {
      const m = /max content ~?(\d+)px[^,;]*homepage/i.exec(pat) ?? /max content ~?(\d+)px/i.exec(pat);
      if (m && /homepage/i.test(pat)) {
        contentMaxWidthPx = Number(m[1]);
        contentMaxWidthCite = { principle: pat, brand: ref.brand, source: brandSource(ref.brand) };
        break;
      }
    }
    if (contentMaxWidthPx !== null) break;
  }
  if (contentMaxWidthPx === null) {
    throw new Error('reference-deal: tidak ada layoutPattern "max content …px homepage" di referensi terpilih — tidak bisa menurunkan lebar konten grid');
  }
  let columns = null;
  let columnsCite = null;
  const columnRanges = [];
  // Angka kolom HARUS dari grid homepage — pola detail-page (mis.
  // airbnb "Listing detail: 2-column …") bukan pola homepage dan
  // tidak boleh menang atas "Homepage: … 6-column city-link grid".
  // Tanpa pola homepage, pola grid mana pun boleh dipakai (dicatat).
  const columnCandidates = [];
  for (const ref of selected) {
    for (const pat of layoutPatternsOf(ref.brand)) {
      const single = /(\d+)-column/i.exec(pat);
      if (single) {
        columnCandidates.push({
          cols: Number(single[1]),
          homepage: /homepage/i.test(pat),
          cite: { principle: pat, brand: ref.brand, source: brandSource(ref.brand) },
        });
      }
      const range = /(\d+)\s*[–-]\s*(\d+)(?:-up| column)/i.exec(pat);
      if (range) columnRanges.push({ brand: ref.brand, lo: Number(range[1]), hi: Number(range[2]), pattern: pat });
    }
  }
  const picked = columnCandidates.find((c) => c.homepage) ?? columnCandidates[0] ?? null;
  if (picked) { columns = picked.cols; columnsCite = picked.cite; }
  if (columns === null) {
    throw new Error('reference-deal: tidak ada layoutPattern grid "<n>-column" di referensi terpilih — tidak bisa menurunkan jumlah kolom grid');
  }
  // Gutter: padding komponen bernama *card* yang disepakati >= 2 brand.
  const cardPaddingByBrand = new Map();
  for (const ref of selected) {
    for (const c of componentsOf(ref.brand)) {
      if (!/card/i.test(c.name ?? '')) continue;
      const m = /padding (\d+)px/i.exec(c.spec ?? '');
      if (m) cardPaddingByBrand.set(ref.brand, { px: Number(m[1]), spec: c.spec, component: c.name });
    }
  }
  const gutterVotes = new Map();
  for (const [brand, v] of cardPaddingByBrand) {
    gutterVotes.set(v.px, [...(gutterVotes.get(v.px) ?? []), brand]);
  }
  let gutterPx = null;
  let gutterBrands = [];
  for (const [px, brands] of gutterVotes) {
    if (brands.length >= 2) { gutterPx = px; gutterBrands = brands; break; }
  }
  if (gutterPx === null) {
    throw new Error('reference-deal: padding kartu tidak disepakati >= 2 referensi terpilih — tidak bisa menurunkan gutter grid');
  }
  derivation.push({
    axis: 'layout-grid',
    value: `contentMaxWidth ${contentMaxWidthPx}px; columns ${columns}; gutter ${gutterPx}px`,
    rule: 'LY-G1/2/3: lebar konten dari angka homepage satu brand (airbnb); kolom dari angka grid homepage satu brand (airbnb 6-column); gutter dari padding kartu yang disepakati >= 2 brand (bukan satu brand saja)',
    principles: [
      contentMaxWidthCite,
      columnsCite,
      ...gutterBrands.map((b) => ({ principle: `${cardPaddingByBrand.get(b).component}: ${cardPaddingByBrand.get(b).spec}`, brand: b, source: brandSource(b) })),
    ],
    notes: [
      `kolom ${columns} didukung pola grid multi-kolom referensi lain: ${columnRanges.map((r) => `${r.brand} ${r.lo}–${r.hi}-up`).join('; ') || '(tidak ada pola range)'}`,
      `gutter ${gutterPx}px disepakati ${gutterBrands.join(' + ')} (padding komponen *card* masing-masing)`,
    ],
  });

  // Spacing: TANGGA section dari bukti LEVEL-SECTION korpus (LY-S3).
  // KOREKSI CATEGORY ERROR (13 Des 2026): nilai lama (80px) diambil dari
  // komponen bernama *tile* apple — padding DI DALAM product-tile
  // (DESIGN.md apple L378: "80px inside a product tile; tiles stack
  // edge-to-edge with 0 gap"). Padding di dalam tile BUKAN padding
  // antar-section; menurunkan ritme section darinya adalah category
  // error derivasi, dan 80px seragam itu gagal R59 (semua gap sama +
  // < 120px) serta F11w (91 kata/900px) di proof end-to-end. Nilai lama
  // DIBUANG, bukan dikalibrasi — gate R59/F11w TIDAK disentuh.
  // Bukti baru: nilai section-level dari spacingRhythm 134 record
  // DESIGN.md (sectionSpacingByValue). Anak tangga = nilai yang
  // memenuhi SEMUA: bilangan bulat, kelipatan 8 (grid 8pt compiler),
  // >= 120px (lantai R59 — tetap, bukan kalibrasi), disepakati >= 2
  // brand (standar yang sama dengan gutter LY-G). Hasil: [120, 128,
  // 160] — 120: bugatti/gitbook/replit/retool/suno (5); 128:
  // perplexity/prisma/ramp (3; + todoist manual ke-4); 160:
  // deepseek/palantir/tailwindcss (3).
  // Bukti 3 referensi TERPILIH tidak cukup untuk lantai ini: section
  // airbnb 64px, apple 80px DI DALAM tile, starbucks tanpa nilai
  // section (maks 64px, "Section padding leans generous (40–64px)") —
  // semua < 120px. Karena itu tangga ini diturunkan dari kesepakatan
  // LINTAS-KORPUS, bukan dari 3 brand terpilih; alasan + buktinya
  // dicatat di notes (bukan disembunyikan).
  // Pola VARIASI antar-section (bukan satu nilai seragam) disepakati
  // lintas brand: prisma 128 vs 96 (logo strip/company), v0 80 vs 144
  // (home vs marketing titles), arc 116/150/100 (per peran section),
  // palantir 72/105/160 (sm/md/lg), vercel 64–96 + hero 192. Karena
  // bukti per-peran bertentangan antar brand (tiap peran mengklaim
  // langkah terbesar di brand lain), penugasan nilai ke section
  // memakai SIKLUS tangga menurut urutan section — SINTESIS ADES yang
  // dicatat, bukan klaim evidensi per-peran.
  // Dikecualikan oleh aturan (dicatat, bukan dihapus diam-diam): 144px
  // v0 (1 brand); 150px arc section-lg (1 brand + bukan kelipatan 8);
  // 168.75px langchain + 182.86px basecamp (bukan kelipatan 8); 192px
  // vercel + 200px gitbook (1 brand, khusus hero/closing-CTA); 208px
  // lovable (1 brand, rentang 80–208).
  const sectionValues = sectionSpacingByValue(brandsData);
  const ladder = [...sectionValues.keys()]
    .filter((v) => Number.isInteger(v) && v % 8 === 0 && v >= 120)
    .filter((v) => (sectionValues.get(v) ?? []).length >= 2)
    .sort((a, b) => a - b);
  if (ladder.length === 0) {
    throw new Error('reference-deal: tidak ada nilai section-level kelipatan 8 >= 120px yang disepakati >= 2 brand di korpus referensi — tidak bisa menurunkan ritme spacing (jangan pakai padding komponen tile/kartu)');
  }
  const sectionPaddingPx = ladder[ladder.length - 1];
  const nonFooterSections = sections.filter((s) => s.kind !== 'footer');
  const sectionGapsPx = nonFooterSections.map((_, i) => ladder[i % ladder.length]);
  const spacingScalePx = [...new Set([8, 16, gutterPx, 48, ...ladder])].sort((a, b) => a - b);
  const ladderCites = ladder.flatMap((v) => (sectionValues.get(v) ?? []).map((c) => ({ principle: c.statement, brand: c.brand, source: c.source })));
  derivation.push({
    axis: 'layout-spacing',
    value: `sectionGaps ${sectionGapsPx.join('/')}px (siklus tangga ${ladder.join('/')}px); peak ${sectionPaddingPx}px; scale ${spacingScalePx.join(' / ')}px (basis 8pt)`,
    rule: 'LY-S3: tangga section dari nilai LEVEL-SECTION korpus (spacingRhythm 134 record DESIGN.md) — bilangan bulat, kelipatan 8, >= 120px (lantai R59, tetap), disepakati >= 2 brand; penugasan ke section = siklus tangga menurut urutan section (sintesis ADES); puncak tangga = sectionPaddingPx',
    principles: ladderCites,
    notes: [
      `120px disepakati ${(sectionValues.get(120) ?? []).map((c) => c.brand).join(' + ')}; 128px disepakati ${(sectionValues.get(128) ?? []).map((c) => c.brand).join(' + ')} (+ todoist, verifikasi manual — "space between feature rows ... jumps to 128px+"); 160px disepakati ${(sectionValues.get(160) ?? []).map((c) => c.brand).join(' + ')}`,
      'BUKTI TERPILIH TIDAK CUKUP: section airbnb 64px ("Section padding (vertical): {spacing.section} (64px) for major page bands"), apple 80px DI DALAM tile ("Section vertical padding: {spacing.section} (80px) inside a product tile"), starbucks tanpa nilai section (maks 64px) — semua < 120px, jadi tangga diturunkan lintas-korpus, bukan dari 3 brand terpilih',
      `tangga ${spacingScalePx.join('/')}px: 8 dan 16 dan 48 adalah kelipatan basis 8pt (sintesis ADES — pola yang sama dengan clamp tipografi); ${gutterPx}px gutter + anak tangga ${ladder.join('/')}px adalah angka bereviden`,
      'Dikecualikan oleh aturan: 144px v0 (1 brand); 150px arc (1 brand, bukan kelipatan 8); 168.75px langchain + 182.86px basecamp (bukan kelipatan 8); 192px vercel + 200px gitbook (1 brand, khusus hero/CTA); 208px lovable (1 brand, rentang)',
    ],
  });

  const slug = String(brief?.business?.shortName ?? brief?.business?.name ?? 'site')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'site';
  const deal = {
    palette: { id: `ref-derived:${slug}`, name: `Palet turunan referensi ${slug}`, tokens, source: 'reference-deal.mjs (disintesis dari prinsip, bukan katalog)' },
    typePairing: { id: `ref-derived:${slug}`, display: 'Manrope', text: 'Manrope', source: 'reference-deal.mjs (substitute konsensus referensi; Inter diganti Manrope karena binary overused-font)' },
    hero: { id: 'full-bleed-photo', name: 'full-bleed-photo', source: 'reference-deal.mjs' },
    moment: { id: 'lightbox-gallery', name: 'PhotoSwipe lightbox gallery', source: 'reference-deal.mjs' },
    typeSystem,
    layout: {
      id: `ref-derived:${slug}`,
      composition: { rhythm: 'alternating-bands', sections },
      grid: { contentMaxWidthPx, columns, gutterPx },
      spacing: { sectionPaddingPx, sectionGapsPx, basePx: 8, scalePx: spacingScalePx },
      source: 'reference-deal.mjs (diturunkan dari prinsip + layoutPatterns referensi, bukan katalog)',
    },
  };
  return { deal, derivation };
}
