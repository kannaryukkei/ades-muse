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
 * Kata kunci bisnis umum (Indonesia + Inggris) -> konteks bisnis indeks.
 * Fase 27 bagian 3: seleksi HARUS membaca konteks bisnis dari brief,
 * bukan hanya kategori kasar. Kegagalan yang diperbaiki: brief Kopi
 * Kertajaya ("Kedai kopi specialty") hanya cocok kategori "E-commerce &
 * Retail" (+3) dengan SEMUA brand kategori itu — starbucks (coffee-retail)
 * ikut seri skor 3 dan kalah urut abjad dari airbnb/meta/mydealz — karena
 * tidak ada kata brief yang cocok dengan slug konteks indeks
 * ("coffee-retail" tidak muncul di teks "kedai kopi specialty").
 *
 * Aturan peta ini (agar bukan hardcode satu bisnis):
 * - Kunci = kata bisnis UMUM (jenis usaha / kata kunci), BUKAN nama brand.
 * - Target = nilai `businessContext` yang ADA di indeks (slug konteks,
 *   bukan brand). Satu kata boleh memetakan ke beberapa konteks terdekat.
 * - Target harus konteks BERSAMA yang bisa dimiliki banyak brand secara
 *   prinsip (mis. "coffee-retail"), bukan slug yang dirancang untuk satu
 *   brand. Brand mana yang akhirnya cocok ditentukan SKOR atas indeks,
 *   bukan oleh peta ini — peta hanya menerjemahkan kosakata brief ke
 *   kosakata indeks. "kopi -> coffee-retail" TIDAK sama dengan
 *   "kopi -> starbucks": bila indeks kelak berisi brand coffee-retail
 *   lain, brand itu ikut bersaing dengan skor yang sama.
 * - Kata yang SUDAH menjadi slug konteks (mis. "retail", "payments",
 *   "ai") tidak perlu dipetakan — pencocokan konteks langsung
 *   menangkapnya. Peta ini hanya untuk kata yang TIDAK ada di indeks.
 * - Bila indeks tidak punya konteks sepadan yang jujur (mis. klinik,
 *   kursus, laundry — tidak ada brand sejenis di korpus 134), kata itu
 *   SENGAJA tidak dipetakan: seleksi jatuh ke skor kategori, bukan ke
 *   konteks terdekat yang menyesatkan. Kekosongan dicatat, bukan diisi.
 * - Pencocokan memakai WORD BOUNDARY atas teks yang sudah dinormalisasi
 *   (huruf kecil, aksen dilucuti: "café" -> "cafe"), sama seperti
 *   pencocokan konteks di bawah. "barber" tidak cocok di dalam
 *   "barbershop"; "bank" tidak cocok di dalam "banking".
 */
export const BUSINESS_KEYWORDS = {
  // Kedai kopi / kafe (walk-in, menu/harga, pelanggan berulang).
  kopi: ['coffee-retail', 'food-beverage'],
  coffee: ['coffee-retail', 'food-beverage'],
  cafe: ['coffee-retail', 'food-beverage'],
  barista: ['coffee-retail', 'food-beverage'],
  espresso: ['coffee-retail', 'food-beverage'],
  latte: ['coffee-retail', 'food-beverage'],
  // Layanan lokal walk-in (barbershop/salon): konteks terdekat yang
  // terukur di indeks — SAMA dengan CONTEXT_SYNONYMS di atas, agar
  // seleksi Kalimas tidak berubah (paritas tercatat, diuji).
  barbershop: ['coffee-retail', 'hospitality', 'retail'],
  barber: ['coffee-retail', 'hospitality', 'retail'],
  pangkas: ['coffee-retail', 'hospitality', 'retail'],
  cukur: ['coffee-retail', 'hospitality', 'retail'],
  salon: ['coffee-retail', 'hospitality', 'retail'],
  // Makan di tempat.
  resto: ['food-beverage', 'hospitality', 'retail'],
  restoran: ['food-beverage', 'hospitality', 'retail'],
  restaurant: ['food-beverage', 'hospitality', 'retail'],
  kuliner: ['food-beverage', 'hospitality', 'retail'],
  bakery: ['food-beverage'],
  roti: ['food-beverage'],
  kue: ['food-beverage'],
  // Penginapan / wisata.
  hotel: ['hospitality', 'travel-marketplace'],
  penginapan: ['hospitality', 'travel-marketplace'],
  homestay: ['hospitality', 'travel-marketplace'],
  villa: ['hospitality', 'travel-marketplace'],
  wisata: ['hospitality', 'travel-marketplace'],
  travel: ['hospitality', 'travel-marketplace'],
  // Toko / mode.
  toko: ['retail'],
  butik: ['retail', 'luxury-fashion'],
  boutique: ['retail', 'luxury-fashion'],
  fashion: ['retail', 'luxury-fashion'],
  // Otomotif.
  bengkel: ['automotive'],
  mobil: ['automotive'],
  motor: ['automotive'],
  otomotif: ['automotive'],
  // Keuangan.
  pembayaran: ['payments', 'fintech'],
  bank: ['consumer-banking', 'financial-services'],
  perbankan: ['consumer-banking', 'financial-services'],
  keuangan: ['fintech', 'financial-services'],
  // Antar / logistik.
  kurir: ['delivery', 'mobility'],
  logistik: ['delivery', 'mobility'],
  // Media / musik.
  berita: ['news-media', 'editorial'],
  musik: ['music-streaming', 'music-creation'],
  music: ['music-streaming', 'music-creation'],
};

/**
 * Turunkan teks konteks dari objek brief (bentuk brief-confirmed.json).
 * Hanya field kosakata bisnis yang dibaca — BUKAN seluruh brief:
 * business.kind/name/shortName, direction.thesis/feeling/colorNotes/
 * stanceFor/stanceAgainst/loadBearingIdea, services[].name/group,
 * audience, content.h1Lines. Field lain (harga, jam, kontak, FAQ,
 * sections, foto) tidak membawa kosakata jenis usaha dan sengaja tidak
 * dibaca — agar kata generik di sana tidak menggeser seleksi.
 * Brief yang tidak berbentuk objek / tanpa field itu -> '' (bukan throw):
 * seleksi tetap jalan dari kindText saja (perilaku lama).
 */
export function briefContextText(brief) {
  if (!brief || typeof brief !== 'object') return '';
  const parts = [];
  const business = brief.business ?? {};
  parts.push(business.kind ?? '', business.name ?? '', business.shortName ?? '');
  const direction = brief.direction ?? {};
  parts.push(
    direction.thesis ?? '',
    direction.feeling ?? '',
    direction.colorNotes ?? '',
    direction.stanceFor ?? '',
    direction.stanceAgainst ?? '',
    direction.loadBearingIdea ?? '',
  );
  for (const s of brief.services ?? []) {
    if (s && typeof s === 'object') parts.push(s.name ?? '', s.group ?? '');
  }
  parts.push(brief.audience ?? '');
  const h1 = brief.content?.h1Lines ?? [];
  if (Array.isArray(h1)) parts.push(...h1);
  return parts.filter((p) => typeof p === 'string' && p.trim()).join(' ');
}

/**
 * Pilih referensi yang cocok dengan brief.
 * @param {object} args
 * @param {string} args.kind — ADES kind dari direction.mjs mapKind
 *   (software/gaming/tech/product/service/place).
 * @param {string} args.kindText — teks kind brief mentah (untuk pencocokan kata kunci).
 * @param {object} args.index — data/reference-learnings/index.json (parsed).
 * @param {number} [args.limit=3] — jumlah referensi yang dipilih.
 * @param {object} [args.brief=null] — objek brief (brief-confirmed.json);
 *   kosakata bisnisnya dibaca via briefContextText. Opsional: tanpa ini
 *   seleksi jalan dari kindText saja (perilaku lama dipertahankan).
 * @param {string} [args.context=null] — teks konteks tambahan mentah
 *   (mis. dirangkai pemanggil dari field brief lain). Opsional.
 * @returns {Array<{brand, source, category, matchScore, matchReasons, principles, guardrails, tradeDressRisk}>}
 *   Deterministik: skor turun, lalu nama brand naik.
 */
export function selectReferences({ kind, kindText = '', index, limit = 3, brief = null, context = null }) {
  const brands = index?.brands ?? {};
  const categoryToKinds = index?.categoryToKinds ?? {};
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Teks konteks = kindText + kosakata brief + konteks tambahan mentah.
  // Dinormalisasi (huruf kecil, aksen dilucuti) agar "café" cocok dengan
  // kata kunci "cafe" dan pencocokan word-boundary konsisten.
  let text = [String(kindText ?? ''), briefContextText(brief), String(context ?? '')]
    .join(' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  // PENTING: kedua perluasan di bawah menguji terhadap TEKS MENTAH
  // (rawText), BUKAN terhadap teks yang sedang ditambah slug. Slug
  // konteks memakai tanda hubung ("coffee-retail"), dan word-boundary
  // menganggap "-" sebagai batas — jadi kata kunci "coffee" akan cocok
  // DI DALAM slug "coffee-retail" yang baru saja ditambahkan, lalu
  // menambahkan "food-beverage" dan menaikkan skor starbucks secara
  // palsu (temuan saat verifikasi: Kalimas 7 -> 11). Menguji terhadap
  // rawText menutup putaran itu: hanya kata yang benar-benar ada di
  // brief yang boleh memicu perluasan.
  const rawText = text;
  // Perluas frasa umum lewat sinonim tercatat (lihat CONTEXT_SYNONYMS).
  for (const [phrase, targets] of Object.entries(CONTEXT_SYNONYMS)) {
    if (rawText.includes(phrase)) text += ` ${targets.join(' ')}`;
  }
  // Perluas kata kunci bisnis umum ke slug konteks indeks (lihat
  // BUSINESS_KEYWORDS). Mekanisme skornya SATU dengan pencocokan konteks
  // di bawah: slug yang ditambahkan di sini dinilai +4 per hit seperti
  // slug yang tertulis langsung di brief. Kata kunci yang cocok + slug
  // yang dihasilkannya dicatat, agar alasan skor bisa diaudit per brand.
  const keywordWords = [];
  const keywordSlugs = new Set();
  for (const [word, targets] of Object.entries(BUSINESS_KEYWORDS)) {
    if (new RegExp(`\\b${escapeRe(word)}\\b`).test(rawText)) {
      keywordWords.push(word);
      for (const t of targets) keywordSlugs.add(t);
      text += ` ${targets.join(' ')}`;
    }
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
    const hits = ctx.filter((c) => c && new RegExp(`\\b${escapeRe(c)}\\b`).test(text));
    if (hits.length > 0) {
      score += 4 * hits.length;
      reasons.push(`konteks bisnis cocok: ${hits.join(', ')}`);
      // Jejak kata kunci: hanya slug yang BERASAL dari perluasan kata
      // kunci yang dicatat di sini (bukan slug yang tertulis langsung di
      // brief) — agar operator bisa melihat kata brief mana yang
      // menggerakkan skor brand ini.
      const keywordHits = hits.filter((h) => keywordSlugs.has(h));
      if (keywordHits.length > 0) {
        reasons.push(`kata kunci brief (${keywordWords.join(', ')}) -> konteks: ${keywordHits.join(', ')}`);
      }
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
