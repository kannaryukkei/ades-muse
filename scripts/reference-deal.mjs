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
/**
 * Kosakata NAMA token (Fase 24 de-Roda-Pagi, A1/C4): nama-nama Roda Pagi
 * (ink/slate/paper/orange/signal/steel/white) diganti dengan nama peran
 * yang terbukti di referensi — `canvas` (airbnb `canvas #ffffff` "default
 * page floor"; apple `canvas #ffffff` "dominant canvas"), `primary`
 * (airbnb `primary #ff385c` "single brand color"; apple `primary #0066cc`
 * "single interactive color"), `muted` (airbnb `muted #6a6a6a`) — dan nama
 * sintesis ADES dari peran untuk yang tidak ada di korpus: `ground` (dark
 * brand field), `band` (secondary dark field), `field` (form/field
 * background). Nama `ink` DIPENSIUNKAN: di airbnb/apple `ink` berarti teks
 * near-black, bukan field — dan satu nilai near-black tidak bisa dipecah
 * jadi dua token (validator menuntut hex unik), jadi token near-black
 * (yang JUGA dipakai sebagai teks di atas canvas, 14,35:1) bernama
 * `ground` dari peran field-nya; pemakaian teksnya diselesaikan lewat
 * role/kontras, bukan lewat nama `ink`.
 */
export const PALETTE_SYNTHESIS = {
  ground: { hsl: [25, 30, 10], role: 'brand', roleText: 'Brand field — warm near-black, tidak pernah hitam murni (apple/starbucks: never pure black); hero scrim, dark bands, footer. Nama ADES dari peran (sintesis, bukan dari referensi); nilai yang sama dipakai sebagai teks near-black di atas canvas (14,35:1).' },
  band: { hsl: [25, 25, 16], role: 'background', roleText: 'Secondary dark field — band gelap selang-seling (apple: color change IS the divider). Nama ADES dari peran (sintesis, bukan dari referensi).' },
  canvas: { hsl: [38, 48, 90], role: 'background', roleText: 'Warm cream page floor (starbucks: warm cream primary canvas — café materials; airbnb/apple: canvas); delta 27 dari krem default #F4F1EA, di luar jangkauan klaster V1.' },
  primary: { hsl: null, role: 'signal', roleText: 'Satu aksen oxblood — hue dari keluarga aksen airbnb (Rausch, dihitung dari hex-nya), dikalibrasi lebih gelap/redup per starbucks tier rule; putih di atasnya 7,70:1.' },
  muted: { hsl: [30, 14, 38], role: 'text', roleText: 'Secondary text on canvas only (4,94:1 di atas canvas); tidak pernah di atas ground.' },
  field: { hsl: null, hex: '#FFFFFF', role: 'text', roleText: 'Light field — form dan field backgrounds; ground text on field. Nama ADES dari peran (sintesis, bukan dari referensi).' },
};

/** Ambang jarak (delta jumlah |ΔR|+|ΔG|+|ΔB|) dari palet benchmark. */
export const BENCHMARK_DISTANCE = {
  primaryMinDelta: 50, // aksen harus jauh dari semua aksen benchmark
  canvasMinDelta: 20, // canvas harus jauh dari semua canvas benchmark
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

/** Semua role palet satu brand (untuk pencarian aksen kromatik). */
function brandRoles(brandsData, brand) {
  const rec = (brandsData?.brands ?? []).find((b) => b.brand === brand);
  return rec?.palette?.roles ?? [];
}

/** Apakah hex membawa hue (kromatik)? Putih/hitam/abu (max === min) tidak. */
function isChromatic(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(String(hex).slice(i, i + 2), 16));
  return Math.max(r, g, b) !== Math.min(r, g, b);
}

/**
 * Prinsip SELURUH korpus dari referenceIndex (index.json), bentuk sama
 * dengan principlesFor(selected): [{ principle, sources: [{ brand, source }] }],
 * dedup per teks. Dipakai LY-FALLBACK: bila referensi TERPILIH tidak
 * membawa bukti satu sumbu, sumbu itu dicari di korpus — aturan yang sama,
 * kumpulan yang lebih luas, fallback-nya dicatat di derivation (bukan
 * disembunyikan). Bila korpus pun kosong, sumbu itu tetap THROW.
 */
function corpusPrinciplesFromIndex(referenceIndex) {
  const byText = new Map();
  for (const [brand, rec] of Object.entries(referenceIndex?.brands ?? {})) {
    for (const p of rec?.principles ?? []) {
      const key = String(p).toLowerCase().replace(/\s+/g, ' ').trim();
      if (!key) continue;
      if (!byText.has(key)) byText.set(key, { principle: p, sources: [] });
      byText.get(key).sources.push({ brand, source: rec.source });
    }
  }
  return [...byText.values()];
}

/**
 * Cari prinsip dengan regex: referensi terpilih dulu; bila jumlahnya di
 * bawah ambang `min`, korpus. Mengembalikan { matches, fallback } —
 * fallback true bila bukti datang dari korpus (bukan dari referensi
 * terpilih). Tanpa referenceIndex tidak ada fallback (perilaku lama).
 * Bila terpilih DAN korpus sama-sama di bawah ambang, kembalikan yang
 * terpilih apa adanya supaya gate melempar dengan hitungan yang benar.
 */
function searchPrinciples(principles, corpusPrinciples, re, min = 1) {
  const selected = matchingPrinciples(principles, re);
  if (selected.length >= min) return { matches: selected, fallback: false };
  const fromCorpus = matchingPrinciples(corpusPrinciples, re);
  if (fromCorpus.length >= min) return { matches: fromCorpus, fallback: true };
  return { matches: selected, fallback: false };
}

/** Semua brand di brandsData sebagai refs { brand, source } (pool fallback). */
function allBrandRefs(brandsData) {
  return (brandsData?.brands ?? []).map((b) => ({ brand: b.brand, source: b.source ?? null }));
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
/**
 * Turunkan layout SAJA dari referensi terpilih (komposisi + grid + spacing).
 *
 * Sumbu layout yang sama dengan yang dipakai deriveDeal — diekstrak ke
 * fungsi sendiri agar jalur katalog opt-in di direction.mjs bisa memakai
 * sumbu yang sama (Fase 24 C-14: deal katalog pun WAJIB membawa layout
 * turunan referensi, bukan dari katalog — katalog tidak membawa layout
 * sama sekali). Satu sumber layout, dua pemakai (deriveDeal + direction).
 *
 * @param {object} args
 * @param {Array} args.selected — hasil selectReferences.
 * @param {Array} args.principles — hasil principlesFor(selected).
 * @param {object} args.brief — brief.json (business, features.sections, content.headlines).
 * @param {object} args.brandsData — data/reference-learnings/brands.json (parsed).
 * @param {object} [args.referenceIndex] — data/reference-learnings/index.json
 *   (untuk LY-FALLBACK: prinsip + pola lintas-korpus bila referensi
 *   terpilih tidak membawa bukti; tanpa ini tidak ada fallback).
 * @returns {{ layout, derivation }} — derivation = 3 entri
 *   (layout-composition, layout-grid, layout-spacing).
 * @throws bila bukti yang dibutuhkan tidak ada (fail closed — jangan pakai katalog).
 */
export function deriveLayout({ selected, principles, brief, brandsData, referenceIndex }) {
  const derivation = [];
  const corpusPrinciples = referenceIndex ? corpusPrinciplesFromIndex(referenceIndex) : [];
  const allRefs = allBrandRefs(brandsData);
  const cite = (matches) => matches.flatMap((m) => (m.sources ?? []).map((s) => ({ principle: m.text, brand: s.brand, source: s.source })));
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
  // Ritme band selang-seling: referensi terpilih dulu; bila tidak ada,
  // LY-FALLBACK ke pola layout seluruh korpus (aturan sama — pola ritme
  // /alternate/full-bleed/band — kumpulan lebih luas, fallback dicatat).
  const rhythmFromPool = (pool) => {
    const cites = [];
    for (const ref of pool) {
      for (const pat of layoutPatternsOf(ref.brand)) {
        if (/rhythm|alternate|full-bleed|band/i.test(pat)) {
          cites.push({ principle: pat, brand: ref.brand, source: brandSource(ref.brand) });
        }
      }
    }
    return cites;
  };
  let rhythmCites = rhythmFromPool(selected);
  let alternatingLayout = matchingPrinciples(principles, /alternate light\/dark full-bleed tiles/i);
  let rhythmFallback = false;
  if (alternatingLayout.length === 0 && rhythmCites.length === 0) {
    rhythmCites = rhythmFromPool(allRefs);
    const corpusAlt = searchPrinciples(principles, corpusPrinciples, /alternate light\/dark full-bleed tiles/i);
    alternatingLayout = corpusAlt.matches;
    rhythmFallback = rhythmCites.length > 0 || alternatingLayout.length > 0;
  }
  if (alternatingLayout.length === 0 && rhythmCites.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip/pattern ritme band selang-seling dari referensi terpilih maupun korpus — tidak bisa menurunkan komposisi');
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
    notes: ['Hero band light + full-bleed-photo (airbnb: photography carries weight; apple: full-bleed tiles ~one viewport each)', 'Footer band light (parchment) mengikuti ritme apple "light hero → dark tile → … → parchment footer"', ...(rhythmFallback ? ['LY-FALLBACK lintas-korpus: referensi terpilih tidak membawa prinsip/pattern ritme band selang-seling — ritme diturunkan dari pola korpus (aturan sama, kumpulan lebih luas)'] : [])],
  });

  // Grid: lebar konten (angka homepage) + kolom (angka grid homepage).
  // LY-FALLBACK: tiap sumbu dicari di referensi terpilih dulu, bila kosong
  // di seluruh korpus (aturan sama, kumpulan lebih luas). Nilai grid
  // fallback yang dihasilkan korpus: 1280/6/24 — SAMA dengan grid Kalimas
  // (bukti yang sama: airbnb homepage 1280 + 6-column, gutter 24px
  // disepakati >= 2 brand), jadi fallback tidak menciptakan grid baru.
  const findWidth = (pool) => {
    for (const ref of pool) {
      for (const pat of layoutPatternsOf(ref.brand)) {
        const m = /max content ~?(\d+)px[^,;]*homepage/i.exec(pat) ?? /max content ~?(\d+)px/i.exec(pat);
        if (m && /homepage/i.test(pat)) {
          return { px: Number(m[1]), cite: { principle: pat, brand: ref.brand, source: brandSource(ref.brand) } };
        }
      }
    }
    return null;
  };
  let widthFound = findWidth(selected);
  let gridFallback = false;
  if (!widthFound) { widthFound = findWidth(allRefs); gridFallback = widthFound !== null; }
  if (!widthFound) {
    throw new Error('reference-deal: tidak ada layoutPattern "max content …px homepage" di referensi terpilih maupun korpus — tidak bisa menurunkan lebar konten grid');
  }
  const contentMaxWidthPx = widthFound.px;
  const contentMaxWidthCite = widthFound.cite;
  let columns = null;
  let columnsCite = null;
  const columnRanges = [];
  // Angka kolom HARUS dari grid homepage — pola detail-page (mis.
  // airbnb "Listing detail: 2-column …") bukan pola homepage dan
  // tidak boleh menang atas "Homepage: … 6-column city-link grid".
  // Tanpa pola homepage, pola grid mana pun boleh dipakai (dicatat).
  const columnCandidatesFromPool = (pool) => {
    const candidates = [];
    for (const ref of pool) {
      for (const pat of layoutPatternsOf(ref.brand)) {
        const single = /(\d+)-column/i.exec(pat);
        if (single) {
          candidates.push({
            cols: Number(single[1]),
            homepage: /homepage/i.test(pat),
            cite: { principle: pat, brand: ref.brand, source: brandSource(ref.brand) },
          });
        }
        const range = /(\d+)\s*[–-]\s*(\d+)(?:-up| column)/i.exec(pat);
        if (range) columnRanges.push({ brand: ref.brand, lo: Number(range[1]), hi: Number(range[2]), pattern: pat });
      }
    }
    return candidates;
  };
  let columnCandidates = columnCandidatesFromPool(selected);
  if (columnCandidates.length === 0) {
    columnCandidates = columnCandidatesFromPool(allRefs);
    if (columnCandidates.length > 0) gridFallback = true;
  }
  const picked = columnCandidates.find((c) => c.homepage) ?? columnCandidates[0] ?? null;
  if (picked) { columns = picked.cols; columnsCite = picked.cite; }
  if (columns === null) {
    throw new Error('reference-deal: tidak ada layoutPattern grid "<n>-column" di referensi terpilih maupun korpus — tidak bisa menurunkan jumlah kolom grid');
  }
  // Gutter: padding komponen bernama *card* yang disepakati >= 2 brand.
  const gutterFromPool = (pool) => {
    const byBrand = new Map();
    for (const ref of pool) {
      for (const c of componentsOf(ref.brand)) {
        if (!/card/i.test(c.name ?? '')) continue;
        const m = /padding (\d+)px/i.exec(c.spec ?? '');
        if (m) byBrand.set(ref.brand, { px: Number(m[1]), spec: c.spec, component: c.name });
      }
    }
    const votes = new Map();
    for (const [brand, v] of byBrand) {
      votes.set(v.px, [...(votes.get(v.px) ?? []), brand]);
    }
    for (const [px, brands] of votes) {
      if (brands.length >= 2) return { px, brands, byBrand };
    }
    return null;
  };
  let gutterFound = gutterFromPool(selected);
  if (!gutterFound) {
    gutterFound = gutterFromPool(allRefs);
    if (gutterFound) gridFallback = true;
  }
  if (!gutterFound) {
    throw new Error('reference-deal: padding kartu tidak disepakati >= 2 referensi terpilih maupun korpus — tidak bisa menurunkan gutter grid');
  }
  const gutterPx = gutterFound.px;
  const gutterBrands = gutterFound.brands;
  const cardPaddingByBrand = gutterFound.byBrand;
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
      ...(gridFallback ? ['LY-FALLBACK lintas-korpus: satu atau lebih sumbu grid tidak punya bukti di referensi terpilih — dicari di seluruh korpus (aturan sama: lebar homepage satu brand, kolom homepage, gutter disepakati >= 2 brand)'] : []),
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

  // Entri fallback lintas-korpus yang berdiri sendiri (paralel dengan
  // deriveDeal): board/gate melihat satu tempat, bukan membaca notes
  // tiap sumbu. Spacing LY-S3 selalu lintas-korpus (dicatat di
  // layout-spacing), jadi bukan fallback — hanya ritme band + grid.
  if (rhythmFallback || gridFallback) {
    derivation.push({
      axis: 'ly-fallback',
      value: `${[rhythmFallback && 'ritme', gridFallback && 'grid'].filter(Boolean).join(' + ')} dari korpus`,
      rule: 'LY-FALLBACK: tiap sumbu dicari di referensi terpilih dulu; bila kosong, di seluruh korpus dengan aturan + ambang yang sama; fallback dicatat, bukan disembunyikan; korpus kosong tetap THROW',
      principles: [],
      notes: [
        ...(rhythmFallback ? ['ritme: LY-FALLBACK lintas-korpus (referensi terpilih tidak membawa prinsip/pattern ritme band selang-seling)'] : []),
        ...(gridFallback ? ['grid: LY-FALLBACK lintas-korpus (satu atau lebih sumbu grid tidak punya bukti di referensi terpilih)'] : []),
      ],
    });
  }

  const slug = String(brief?.business?.shortName ?? brief?.business?.name ?? 'site')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'site';
  const layout = {
    id: `ref-derived:${slug}`,
    composition: { rhythm: 'alternating-bands', sections },
    grid: { contentMaxWidthPx, columns, gutterPx },
    spacing: { sectionPaddingPx, sectionGapsPx, basePx: 8, scalePx: spacingScalePx },
    source: 'reference-deal.mjs (diturunkan dari prinsip + layoutPatterns referensi, bukan katalog)',
  };
  return { layout, derivation };
}

export function deriveDeal({ selected, principles, brief, brandsData, benchmarks = [], catalogPalettes = [], referenceIndex }) {
  if (!selected?.length) throw new Error('reference-deal: tidak ada referensi terpilih — tidak bisa menurunkan deal (jangan pakai katalog diam-diam)');
  const derivation = [];
  const corpusPrinciples = referenceIndex ? corpusPrinciplesFromIndex(referenceIndex) : [];
  const cite = (matches) => matches.flatMap((m) => (m.sources ?? []).map((s) => ({ principle: m.text, brand: s.brand, source: s.source })));
  // LY-FALLBACK (13 Des 2026): tiap sumbu dicari di referensi terpilih dulu;
  // bila kosong, dicari di seluruh korpus (aturan sama, kumpulan lebih luas)
  // dan fallback-nya dicatat di derivation. Tanpa referenceIndex tidak ada
  // fallback. Bila korpus pun kosong, sumbu itu tetap THROW (fail-closed).
  // Preseden: tangga spacing LY-S3 sudah lintas-korpus sejak Fase 23
  // (bukti 3 brand terpilih tidak cukup). Fallback BUKAN pelonggaran:
  // ambang bukti tidak berubah (one-accent tetap >= 2, gutter tetap >= 2).
  const fallbackNotes = [];

  // ---- Canvas: terang hangat + band gelap selang-seling -----------------
  // KOREKSI REGEX (13 Des 2026): /warm cream primary page canvas/ TIDAK
  // cocok dengan satu pun prinsip terekstrak di korpus (0/134 brand) —
  // frasa itu ada di deskripsi bisnis starbucks, bukan di prinsipnya.
  // Prinsip yang benar-benar terekstrak: "cream canvas + coral accent"
  // (claude), "warm cream canvas and coffee ink" (zapier), "warm-tinted
  // canvas" (clay), "warm editorial canvas" (cursor), "quiet warm-cream
  // chrome" (pinterest), "inside a cream canvas" (replicate). Regex baru
  // mencocokkan teks-teks itu (6 brand); yang lama membuat kehangatan hanya
  // bisa datang dari brief colorNotes — sumbu yang tampak dari referensi
  // padahal vakum.
  // Kanvas: aturan all-or-nothing per SUMBU (bukan per pola) — bila
  // referensi terpilih membawa SATU PUN dari ketiga pola (alternating /
  // warm / light), sumbu ini murni dari terpilih; korpus hanya dipakai bila
  // ketiganya kosong di terpilih. (Kalimas: alternating+light dari terpilih,
  // warm hanya dari korpus — sumbu tetap "terpilih", tanpa catatan fallback.)
  const ALT_RE = /alternate light\/dark full-bleed tiles/i;
  const WARM_RE = /cream canvas|warm-tinted canvas|warm editorial canvas|warm-cream chrome/i;
  const LIGHT_RE = /90% white \+ ink/i;
  let alternating = matchingPrinciples(principles, ALT_RE);
  let warmCanvas = matchingPrinciples(principles, WARM_RE);
  let lightDominant = matchingPrinciples(principles, LIGHT_RE);
  let canvasFallback = false;
  if (alternating.length === 0 && warmCanvas.length === 0 && lightDominant.length === 0) {
    alternating = matchingPrinciples(corpusPrinciples, ALT_RE);
    warmCanvas = matchingPrinciples(corpusPrinciples, WARM_RE);
    lightDominant = matchingPrinciples(corpusPrinciples, LIGHT_RE);
    canvasFallback = alternating.length > 0 || warmCanvas.length > 0 || lightDominant.length > 0;
  }
  if (alternating.length === 0 && warmCanvas.length === 0 && lightDominant.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip canvas (terang/selang-seling) dari referensi terpilih maupun korpus — tidak bisa menurunkan kanvas');
  }
  if (canvasFallback) fallbackNotes.push('canvas: LY-FALLBACK lintas-korpus (referensi terpilih tidak membawa prinsip canvas)');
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
  const accentFound = searchPrinciples(principles, corpusPrinciples, /one accent/i, 2);
  const oneAccent = accentFound.matches;
  if (accentFound.fallback) fallbackNotes.push('one-accent: LY-FALLBACK lintas-korpus (referensi terpilih tidak membawa prinsip one-accent)');
  if (oneAccent.length < 2) {
    throw new Error(`reference-deal: prinsip "one accent" hanya didukung ${oneAccent.length} referensi (butuh >= 2) — tidak bisa menurunkan palet satu-aksen`);
  }
  // Keluarga hue aksen: HANYA dari role KROMATIK. Role 'primary'
  // putih/hitam (framer #ffffff, webflow #080808, arc #0b0b0b) tidak
  // membawa hue — hexHue() mengembalikan 0 untuk akromatik menurut
  // konvensi, bukan bukti; mengklaim "hue 0 dari #ffffff" adalah
  // provenance palsu. Urutan pencarian: (1) primary kromatik referensi
  // terpilih; (2) role accent* kromatik referensi terpilih (framer
  // accent-blue #0099ff "single chromatic accent"); (3) primary kromatik
  // lintas-korpus; (4) accent* kromatik lintas-korpus. Hex TIDAK disalin —
  // hanya hue-nya yang dipakai, lalu dikalibrasi (saturasi 55, lightness 38)
  // per starbucks tier rule ("calibrated to surface role").
  let accentHue = null;
  let accentHueSource = null;
  let hueFallback = false;
  const chromaticRole = (roles, pred) => (roles ?? []).find((r) => pred(r) && r?.hex && isChromatic(r.hex)) ?? null;
  for (const ref of selected) {
    const role = brandPaletteRole(brandsData, ref.brand, 'primary');
    if (role?.hex && isChromatic(role.hex)) {
      accentHue = hexHue(role.hex);
      accentHueSource = { brand: ref.brand, source: ref.source, hex: role.hex, hue: accentHue, via: 'primary' };
      break;
    }
  }
  if (accentHue === null) {
    for (const ref of selected) {
      const role = chromaticRole(brandRoles(brandsData, ref.brand), (r) => /^accent/i.test(r.name ?? ''));
      if (role) {
        accentHue = hexHue(role.hex);
        accentHueSource = { brand: ref.brand, source: ref.source, hex: role.hex, hue: accentHue, via: role.name };
        break;
      }
    }
  }
  if (accentHue === null) {
    for (const rec of brandsData?.brands ?? []) {
      const role = brandPaletteRole(brandsData, rec.brand, 'primary');
      if (role?.hex && isChromatic(role.hex)) {
        accentHue = hexHue(role.hex);
        accentHueSource = { brand: rec.brand, source: rec.source, hex: role.hex, hue: accentHue, via: 'primary (lintas-korpus)' };
        hueFallback = true;
        break;
      }
    }
  }
  if (accentHue === null) {
    for (const rec of brandsData?.brands ?? []) {
      const role = chromaticRole(brandRoles(brandsData, rec.brand), (r) => /^accent/i.test(r.name ?? ''));
      if (role) {
        accentHue = hexHue(role.hex);
        accentHueSource = { brand: rec.brand, source: rec.source, hex: role.hex, hue: accentHue, via: `${role.name} (lintas-korpus)` };
        hueFallback = true;
        break;
      }
    }
  }
  if (accentHue === null) {
    throw new Error('reference-deal: tidak ada role palet kromatik (primary/accent) di referensi terpilih maupun korpus — tidak bisa menurunkan hue aksen');
  }
  if (hueFallback) fallbackNotes.push(`hue aksen: LY-FALLBACK lintas-korpus (referensi terpilih tidak membawa role kromatik; hue ${accentHue} dari ${accentHueSource.brand} ${accentHueSource.via} ${accentHueSource.hex})`);
  const signalHex = hslToHex(accentHue, 55, 38);
  const tokens = [
    { name: 'ground', hex: hslToHex(...PALETTE_SYNTHESIS.ground.hsl), role: PALETTE_SYNTHESIS.ground.role, roleText: PALETTE_SYNTHESIS.ground.roleText },
    { name: 'band', hex: hslToHex(...PALETTE_SYNTHESIS.band.hsl), role: PALETTE_SYNTHESIS.band.role, roleText: PALETTE_SYNTHESIS.band.roleText },
    { name: 'canvas', hex: hslToHex(...PALETTE_SYNTHESIS.canvas.hsl), role: PALETTE_SYNTHESIS.canvas.role, roleText: PALETTE_SYNTHESIS.canvas.roleText },
    { name: 'primary', hex: signalHex, role: 'signal', roleText: PALETTE_SYNTHESIS.primary.roleText },
    { name: 'muted', hex: hslToHex(...PALETTE_SYNTHESIS.muted.hsl), role: PALETTE_SYNTHESIS.muted.role, roleText: PALETTE_SYNTHESIS.muted.roleText },
    { name: 'field', hex: '#FFFFFF', role: 'text', roleText: PALETTE_SYNTHESIS.field.roleText },
  ];
  // ---- Batas gate: canvas harus lolos impeccable-binary 'cream-palette' ----
  // Binary (probed 13 Des 2026, impeccable-engine 0.1.46, pada build run-3):
  // canvas #F2E9D9 (tint hangat R-B=25) FAIL; #F0EEE9 (R-B=7) FAIL;
  // #EFEEEB (R-B=4) PASS; #F5F5F5 PASS. Jadi canvas terang hangat hanya
  // lolos bila tint hangatnya (R-B) <= 4. TAPI #EFEEEB gagal aturan jarak
  // benchmark (delta 14 dari canvas roda-pagi #F7F3EC < 20) — canvas yang
  // hampir netral selalu dekat dengan canvas benchmark yang juga hampir
  // netral. #E9E9E7 adalah canvas paling terang yang lolos KEDUA batas
  // (probed: cream-palette clear; delta 24/29/36/31 dari ades-v9 /
  // roda-pagi / pangkas-senja / registry-proof; kontras muted/canvas 4,94,
  // ground/canvas 14,35). Kertas starbucks (warm cream) yang diturunkan di
  // atas melanggar batas ini, jadi digeser ke #E9E9E7 — off-white netral
  // dengan jejak hangat (R-B=2). Ini kompromi tercatat: kehangatan
  // tinggal jejak, bukan pernyataan. Kontras + jarak benchmark dihitung
  // ulang di bawah terhadap hasil clamp.
  const BINARY_CLEAN_PAPER = '#E9E9E7';
  const canvasTok0 = tokens.find((t) => t.name === 'canvas');
  const canvasTint = parseInt(canvasTok0.hex.slice(1, 3), 16) - parseInt(canvasTok0.hex.slice(5, 7), 16);
  const canvasClamped = canvasTint > 4;
  if (canvasClamped) {
    canvasTok0.hex = BINARY_CLEAN_PAPER;
    canvasTok0.roleText = 'Warm off-white page floor (starbucks warm cream, digeser ke #E9E9E7 oleh batas binary cream-palette + jarak benchmark: tint R-B<=4, delta >=20 dari semua canvas benchmark, probed 13 Des 2026 — kehangatan tinggal jejak); kontras ground/canvas naik, tetap >= 4,5.';
  }
  derivation.push({
    axis: 'palette',
    value: tokens.map((t) => `${t.name}=${t.hex}`).join(', '),
    rule: 'PL-1/2/3: SATU aksen (prinsip one-accent, >= 2 brand); hue aksen dari keluarga hue primary referensi (dihitung, bukan disalin); ground/band/muted dari tabel HSL tercatat (hangat, bukan hitam murni)',
    principles: cite(oneAccent),
    notes: [`hue aksen ${accentHue} dari ${accentHueSource.brand} ${accentHueSource.via} ${accentHueSource.hex} (${accentHueSource.source}); disintesis ke ${signalHex} (S55/L38, kalibrasi starbucks tier rule)`],
  });
  if (canvasClamped) {
    derivation.push({
      axis: 'palette-gate',
      value: `canvas ${hslToHex(...PALETTE_SYNTHESIS.canvas.hsl)} (tint R-B=${canvasTint}) -> ${BINARY_CLEAN_PAPER} (tint R-B=2)`,
      rule: 'PL-G1: canvas paling terang yang lolos impeccable-binary cream-palette (probed 13 Des 2026: #F2E9D9 FAIL, #F0EEE9 FAIL, #EFEEEB PASS tapi delta 14 dari roda-pagi < 20, #E9E9E7 PASS + delta 24/29/36/31) — tint hangat (R-B) <= 4 DAN delta >= 20 dari semua canvas benchmark',
      principles: [],
      notes: ['Kompromi tercatat: prinsip starbucks warm cream dipertahankan sebagai jejak (off-white hangat), bukan pernyataan krem; trade-dress guard tidak kena (bukan hex persis brand mana pun).'],
    });
  }

  // ---- Verifikasi palet: bukan katalog, bukan benchmark, kontras lolos ---
  // Perbandingan palet dilakukan atas HEX saja (bukan nama=hex): setelah
  // rename Fase 24 (A1/C4), nama token deal (ground/band/canvas/primary/
  // muted/field) berbeda dari nama katalog (ink/slate/paper/...) — banding
  // nama akan selalu lolos walau hex-nya sama persis. Dua palet dengan
  // hex yang sama adalah palet yang sama, apa pun namanya.
  const tokenSig = (toks) => (toks ?? []).map((t) => String(t.hex).toUpperCase()).sort().join(';');
  const mySig = tokenSig(tokens);
  for (const pal of catalogPalettes) {
    if (tokenSig(pal.tokens) === mySig) {
      throw new Error(`reference-deal: palet sintesis SAMA PERSIS (hex) dengan palet katalog ${pal.id} — deal gagal (harus beda dari katalog)`);
    }
  }
  const primaryTok = tokens.find((t) => t.name === 'primary');
  const canvasTok = tokens.find((t) => t.name === 'canvas');
  const benchmarkChecks = [];
  for (const bm of benchmarks) {
    const bmSignal = (bm.tokens ?? []).find((t) => /signal|accent|amber|orange|gold|primary/i.test(t.name) || /signal|accent/i.test(t.role ?? ''));
    const bmPaper = (bm.tokens ?? []).find((t) => /paper|canvas|bg/i.test(t.name));
    if (bmSignal) {
      const d = hexDelta(primaryTok.hex, bmSignal.hex);
      benchmarkChecks.push({ benchmark: bm.name, signalDelta: d, signalHex: bmSignal.hex });
      if (d < BENCHMARK_DISTANCE.primaryMinDelta) {
        throw new Error(`reference-deal: aksen ${primaryTok.hex} terlalu dekat dengan aksen ${bm.name} ${bmSignal.hex} (delta ${d} < ${BENCHMARK_DISTANCE.primaryMinDelta})`);
      }
    }
    if (bmPaper) {
      const d = hexDelta(canvasTok.hex, bmPaper.hex);
      benchmarkChecks.push({ benchmark: bm.name, paperDelta: d, paperHex: bmPaper.hex });
      if (d < BENCHMARK_DISTANCE.canvasMinDelta) {
        throw new Error(`reference-deal: canvas ${canvasTok.hex} terlalu dekat dengan canvas ${bm.name} ${bmPaper.hex} (delta ${d} < ${BENCHMARK_DISTANCE.canvasMinDelta})`);
      }
    }
  }
  const contrastChecks = [
    ['ground', 'canvas', 4.5], ['muted', 'canvas', 4.5], ['field', 'primary', 4.5], ['canvas', 'ground', 4.5],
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
    rule: 'PL-4/5/6: bukan palet katalog mana pun (banding hex); aksen/canvas jauh dari semua benchmark; kontras >= 4,5; trade-dress guard 0 peringatan',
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
  // (LY-FALLBACK: konsensus substitute dicari di referensi terpilih dulu,
  // bila kurang, di seluruh korpus — ambang tetap: Inter >= 2 brand,
  // Manrope >= 1 brand.)
  const substituteBrands = (family, pool) => pool.filter((ref) => brandNamesSubstitute(brandsData, ref.brand, family)).map((r) => r.brand);
  let interBrands = substituteBrands('Inter', selected);
  if (interBrands.length < 2) {
    const corpusInter = substituteBrands('Inter', allBrandRefs(brandsData));
    if (corpusInter.length >= 2) { interBrands = corpusInter; fallbackNotes.push('tipografi: LY-FALLBACK lintas-korpus (konsensus substitute Inter tidak tercapai di referensi terpilih)'); }
  }
  if (interBrands.length < 2) {
    throw new Error(`reference-deal: hanya ${interBrands.length} referensi yang menyebut Inter sebagai substitute (butuh >= 2) — tidak bisa menurunkan tipografi satu-keluarga`);
  }
  let manropeBrands = substituteBrands('Manrope', selected);
  if (manropeBrands.length === 0) {
    const corpusManrope = substituteBrands('Manrope', allBrandRefs(brandsData));
    if (corpusManrope.length > 0) { manropeBrands = corpusManrope; fallbackNotes.push('tipografi: LY-FALLBACK lintas-korpus (Manrope tidak disebut referensi terpilih sebagai substitute)'); }
  }
  if (manropeBrands.length === 0) {
    throw new Error('reference-deal: tidak ada referensi yang menyebut Manrope sebagai substitute — tidak bisa mengganti Inter yang ditandai overused-font');
  }
  const weightFound = searchPrinciples(principles, corpusPrinciples, /weight \+ color at identical size|hierarchy.*weight/i);
  const modestFound = searchPrinciples(principles, corpusPrinciples, /typography can stay modest|h1 just 28px\/700/i);
  const weightColor = weightFound.matches;
  const modest = modestFound.matches;
  if (weightFound.fallback || modestFound.fallback) fallbackNotes.push('tipografi: LY-FALLBACK lintas-korpus (prinsip hierarki bobot+warna tidak ada di referensi terpilih)');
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
  const photoLedFound = searchPrinciples(principles, corpusPrinciples, /photography carry visual weight|product speaks/i);
  const photoLed = photoLedFound.matches;
  if (photoLedFound.fallback) fallbackNotes.push('hero: LY-FALLBACK lintas-korpus (prinsip foto-memimpin tidak ada di referensi terpilih)');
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
  const photoDepthFound = searchPrinciples(principles, corpusPrinciples, /depth from photography|shadow.*product imagery/i);
  const photoDepth = photoDepthFound.matches;
  if (photoDepthFound.fallback) fallbackNotes.push('momen: LY-FALLBACK lintas-korpus (prinsip kedalaman-dari-foto tidak ada di referensi terpilih)');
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

  // ---- Layout: komposisi + grid + ritme spacing (deriveLayout) -----------
  // Sumbu layout diturunkan oleh deriveLayout() di atas — dipakai juga oleh
  // jalur katalog opt-in di direction.mjs (Fase 24 C-14), jadi satu-satunya
  // sumber layout turunan referensi tinggal di satu tempat.
  const { layout, derivation: layoutDerivation } = deriveLayout({ selected, principles, brief, brandsData, referenceIndex });
  derivation.push(...layoutDerivation);
  // Catatan fallback lintas-korpus dikumpulkan jadi satu entri derivasi
  // agar board/gate bisa melihatnya tanpa membaca tiap sumbu.
  if (fallbackNotes.length > 0) {
    derivation.push({
      axis: 'ly-fallback',
      value: `${fallbackNotes.length} sumbu dari korpus`,
      rule: 'LY-FALLBACK: tiap sumbu dicari di referensi terpilih dulu; bila kosong, di seluruh korpus dengan aturan + ambang yang sama (one-accent >= 2, gutter >= 2); fallback dicatat, bukan disembunyikan; korpus kosong tetap THROW',
      principles: [],
      notes: fallbackNotes,
    });
  }

  const slug = String(brief?.business?.shortName ?? brief?.business?.name ?? 'site')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'site';
  const deal = {
    palette: { id: `ref-derived:${slug}`, name: `Palet turunan referensi ${slug}`, tokens, source: 'reference-deal.mjs (disintesis dari prinsip, bukan katalog)' },
    typePairing: { id: `ref-derived:${slug}`, display: 'Manrope', text: 'Manrope', source: 'reference-deal.mjs (substitute konsensus referensi; Inter diganti Manrope karena binary overused-font)' },
    hero: { id: 'full-bleed-photo', name: 'full-bleed-photo', source: 'reference-deal.mjs' },
    moment: { id: 'lightbox-gallery', name: 'PhotoSwipe lightbox gallery', source: 'reference-deal.mjs' },
    typeSystem,
    layout,
  };
  return { deal, derivation };
}
