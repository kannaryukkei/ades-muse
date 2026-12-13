#!/usr/bin/env node
/**
 * reference-learnings.mjs — ADES Fase 22: pembelajaran referensi sebagai
 * penentu arah desain.
 *
 * Sumber: VoltAgent/awesome-design-md (MIT, komit f263c872) — 134 file
 * DESIGN.md sistem desain brand, diekstrak Fase 22 menjadi
 * data/reference-learnings/ (brands.json + index.json +
 * contradictions.json + principles.json).
 *
 * Prinsip "gelas kosong" (putusan user 13 Des 2026): arah desain TIDAK
 * boleh ditentukan verdict user (keruh — user bukan orang desain) dan
 * TIDAK BOLEH ditentukan default Roda Pagi. Arah datang dari pembelajaran
 * referensi (air bersih): keputusan desain yang terbukti di pasar.
 * Peran user = VETO di akhir, bukan menyetir arah.
 *
 * ATURAN YANG TIDAK BOLEH DILANGGAR modul ini:
 * - Pembelajaran disimpan PER BRAND + PER KONTEKS (jenis bisnis/audiens).
 *   TIDAK ADA aturan universal dari koleksi ini: brand yang berbeda
 *   memberi instruksi yang bertentangan (Stripe: pill; Linear: jangan
 *   pill), dan keduanya benar di dalam brand masing-masing.
 * - Token hex adalah TOKEN BRAND ("as is", tanpa garansi) — bukan aturan.
 *   Jangan pernah menyalin identitas visual satu brand utuh (trade dress).
 * - Seleksi referensi DETERMINISTIK dan murni fungsi dari brief (kind +
 *   kata kunci) + indeks — tanpa penilaian agen, tanpa verdict user.
 * - Setiap keputusan arah yang memakai pembelajaran ini WAJIB mencatat
 *   brand + file DESIGN.md sumbernya (traceability).
 *
 * Modul ini murni (pure): tidak membaca file sendiri. Pemuatan indeks
 * dilakukan pemanggil (direction.mjs / qa-reference-guard.mjs).
 */

export const REFERENCE_LEARNINGS_VERSION = 1;

// Kategori README yang TIDAK BOLEH dipakai sebagai referensi arah:
// Retro Web adalah arsip nostalgia 1990-an, bukan arah untuk klien kini.
export const EXCLUDED_CATEGORIES = new Set(['Retro Web']);

// Frasa brief yang umum dipetakan ke konteks bisnis indeks. Deterministik
// dan tercatat — bukan penilaian agen: "landing page" adalah produk dari
// website-builder/web-builder, apa pun kata yang dipakai brief untuk itu.
// Tanpa peta ini, brief "Jasa pembuatan landing page" tidak pernah cocok
// dengan framer/webflow karena indeks memakai istilah "website-builder".
export const CONTEXT_SYNONYMS = {
  'landing page': ['website-builder', 'web-builder'],
  'pembuatan website': ['website-builder', 'web-builder'],
  'pembuatan situs': ['website-builder', 'web-builder'],
  'toko online': ['e-commerce', 'ecommerce-platform'],
  'jasa keuangan': ['fintech', 'financial-services'],
  // Layanan lokal walk-in (barbershop/salon): pola layanannya sama dengan
  // coffee-retail (walk-in, daftar menu/harga, pelanggan berulang, material
  // hangat — starbucks), hospitality (booking + kepercayaan + foto-memimpin
  // — airbnb), dan retail (kejelasan harga/produk premium — apple).
  // Dicatat eksplisit di sini (bukan penilaian agen saat run): barbershop
  // tidak punya konteks sendiri di indeks (tidak ada grooming/salon),
  // jadi dipetakan ke konteks layanan-lokal terdekat yang terukur.
  'barbershop': ['coffee-retail', 'hospitality', 'retail'],
  'salon': ['coffee-retail', 'hospitality', 'retail'],
};

/**
 * Pilih referensi yang cocok dengan brief.
 * @param {object} args
 * @param {string} args.kind — ADES kind dari direction.mjs mapKind
 *   (software/gaming/tech/product/service/place).
 * @param {string} args.kindText — teks kind brief mentah (untuk pencocokan kata kunci).
 * @param {object} args.index — data/reference-learnings/index.json (parsed).
 * @param {number} [args.limit=3] — jumlah referensi yang dipilih.
 * @returns {Array<{brand, source, category, matchScore, matchReasons, principles, guardrails, tradeDressRisk}>}
 *   Deterministik: skor turun, lalu nama brand naik.
 */
export function selectReferences({ kind, kindText = '', index, limit = 3 }) {
  const brands = index?.brands ?? {};
  const categoryToKinds = index?.categoryToKinds ?? {};
  let text = String(kindText ?? '').toLowerCase();
  // Perluas frasa umum lewat sinonim tercatat (lihat CONTEXT_SYNONYMS).
  for (const [phrase, targets] of Object.entries(CONTEXT_SYNONYMS)) {
    if (text.includes(phrase)) text += ` ${targets.join(' ')}`;
  }
  const scored = [];
  for (const [brand, info] of Object.entries(brands)) {
    const category = info.category ?? '';
    if (EXCLUDED_CATEGORIES.has(category)) continue;
    const kinds = categoryToKinds[category] ?? [];
    let score = 0;
    const reasons = [];
    if (kinds.includes(kind)) {
      score += 3;
      reasons.push(`kategori "${category}" memetakan ke kind "${kind}"`);
    }
    // Kata kunci konteks bisnis cocok dengan businessContext brand.
    // Bobot +4 per kata kunci — LEBIH BESAR dari kecocokan kategori (+3):
    // konteks bisnis adalah sinyal SPESIFIK (bisnis brand itu sendiri),
    // sementara kind adalah keranjang kasar (31 brand berbagi kind
    // "service"). Tanpa ini, framer/webflow (website-builder) selalu kalah
    // dari brand service apa pun yang urut abjad lebih dulu.
    // Pencocokan memakai WORD BOUNDARY (bukan substring): konteks "ai"
    // tidak boleh cocok di dalam kata "retail" (temuan proof experiment
    // 13 Des 2026: anthropic lolos seleksi barbershop hanya karena "ai"
    // adalah substring "retail"). Aturan yang sama sudah dipakai mapKind
    // di direction.mjs; di sini disamakan.
    const ctx = (info.businessContext ?? []).map((c) => String(c).toLowerCase());
    const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const hits = ctx.filter((c) => c && new RegExp(`\\b${escapeRe(c)}\\b`).test(text));
    if (hits.length > 0) {
      score += 4 * hits.length;
      reasons.push(`konteks bisnis cocok: ${hits.join(', ')}`);
    }
    if (score === 0) continue;
    scored.push({
      brand,
      source: info.source ?? null,
      category,
      matchScore: score,
      matchReasons: reasons,
      principles: info.principles ?? [],
      guardrails: info.guardrails ?? { do: 0, dont: 0 },
      tradeDressRisk: info.tradeDressRisk ?? [],
    });
  }
  scored.sort((a, b) => b.matchScore - a.matchScore || a.brand.localeCompare(b.brand));
  return scored.slice(0, limit);
}

/**
 * Kumpulkan prinsip abstrak dari referensi terpilih (dedup, sumber tercatat).
 * @param {Array} selected — hasil selectReferences.
 * @returns {Array<{principle, sources: [{brand, source}]}>}
 */
export function principlesFor(selected) {
  const byText = new Map();
  for (const ref of selected ?? []) {
    for (const p of ref.principles ?? []) {
      const key = String(p).toLowerCase().replace(/\s+/g, ' ').trim();
      if (!key) continue;
      if (!byText.has(key)) byText.set(key, { principle: p, sources: [] });
      byText.get(key).sources.push({ brand: ref.brand, source: ref.source });
    }
  }
  return [...byText.values()];
}

/**
 * Konflik antar referensi terpilih pada dimensi yang sama.
 * @param {Array} selected — hasil selectReferences.
 * @param {Array} contradictions — data/reference-learnings/contradictions.json (candidates).
 * @returns {Array} kontradiksi yang menyentuh referensi terpilih.
 *   Status "candidate" berarti BELUM terverifikasi manusia — dicatat sebagai
 *   konflik yang harus diputuskan per konteks, bukan sebagai fakta.
 *   Bentuk entri diagregasi: tiap sisi berisi DAFTAR brand + contoh aturan.
 */
export function conflictsFor(selected, contradictions) {
  const names = new Set((selected ?? []).map((s) => s.brand));
  return (contradictions ?? []).filter((c) => {
    const a = c.sideA?.brands ?? (c.sideA?.brand ? [c.sideA.brand] : []);
    const b = c.sideB?.brands ?? (c.sideB?.brand ? [c.sideB.brand] : []);
    return a.some((x) => names.has(x)) || b.some((x) => names.has(x));
  }).map((c) => ({
    id: c.id,
    dimension: c.dimension,
    positions: c.positions ?? null,
    sideA: c.sideA,
    sideB: c.sideB,
    bothSides: c.bothSides ?? [],
    status: c.status ?? 'candidate',
    resolution: c.resolution ?? 'Per-brand + per konteks; bukan aturan universal.',
  }));
}

/**
 * Sintesis postur satu kalimat dari prinsip referensi terpilih.
 * Template deterministik — bukan penilaian agen.
 */
export function postureFor(selected, principles) {
  if (!selected?.length) return null;
  const top = (principles ?? []).slice(0, 3).map((p) => p.principle);
  const brands = selected.map((s) => s.brand).join(', ');
  if (top.length === 0) {
    return `Arah dari referensi: ${brands} (tidak ada prinsip abstrak yang tercatat untuk referensi ini).`;
  }
  return `Arah dari referensi (${brands}): ${top.join('; ')}.`;
}

/**
 * Trade-dress guard (murni): bandingkan token hasil build dengan token
 * brand referensi. Peringatan bila ≥2 hex distintif cocok persis dengan
 * SATU brand (di luar putih #FFFFFF dan hitam murni) — tanda output
 * terlalu mirip identitas satu brand.
 * @param {object} args
 * @param {Array<{name, hex}>} args.tokens — token palet hasil build.
 * @param {string} [args.displayFamily] — keluarga display hasil build.
 * @param {object} args.brandsData — data/reference-learnings/brands.json (parsed).
 * @returns {Array<{brand, source, matchedHexes, displayMatch, level}>}
 */
export function tradeDressGuard({ tokens = [], displayFamily = null, brandsData }) {
  const IGNORED_HEX = new Set(['#FFFFFF', '#000000']);
  const built = new Map(
    tokens.map((t) => [String(t.hex ?? '').toUpperCase(), t.name ?? '']),
  );
  const warnings = [];
  for (const b of brandsData?.brands ?? []) {
    const roles = b.palette?.roles ?? [];
    const matched = roles
      .filter((r) => r.hex && !IGNORED_HEX.has(String(r.hex).toUpperCase()))
      .filter((r) => built.has(String(r.hex).toUpperCase()))
      .map((r) => ({ name: r.name, hex: String(r.hex).toUpperCase(), role: r.role ?? '' }));
    const displayMatch = displayFamily
      ? (b.typography?.display?.family ?? '') === displayFamily
      : false;
    const distinctive = matched.length + (displayMatch ? 1 : 0);
    if (distinctive >= 2) {
      warnings.push({
        brand: b.brand,
        source: b.source,
        matchedHexes: matched,
        displayMatch,
        level: 'warn',
        note: `${distinctive} penanda distintif cocok persis dengan ${b.brand} — periksa apakah output terlalu mirip identitas brand ini (trade dress). Hex adalah token brand "as is", jadi cocok persis bisa kebetulan; putusan akhir di tangan operator.`,
      });
    }
  }
  warnings.sort((a, b) => (b.matchedHexes.length + (b.displayMatch ? 1 : 0)) - (a.matchedHexes.length + (a.displayMatch ? 1 : 0)) || a.brand.localeCompare(b.brand));
  return warnings;
}
