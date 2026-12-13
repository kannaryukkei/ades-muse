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

export const REFERENCE_DEAL_VERSION = 2;
// v2 (Fase 27, 13 Des 2026): derivasi jadi PILIHAN di antara alternatif
// (kandidat + skor di derivation, lihat CHOICE_WEIGHTS di bawah) + slot
// deal baru anatomy/motion/density dari pool tambang. NILAI sumbu lama
// Kalimas dibekukan (lihat test/fixtures/kalimas-deal-baseline-v1.json);
// yang berubah adalah FORMAT derivation (kandidat tercatat) + 3 slot baru.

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
 * Pool tambang (Fase 26, wiring) — data/direction-axes.json sebagai tier
 * bukti KETIGA derivasi deal, setelah (1) referensi terpilih dan (2) korpus
 * LY-FALLBACK. Aturan prioritas (lihat docs/qa/direction-wiring.md):
 * jalur lama yang sudah punya nilai sourced MENANG; pool hanya dipakai di
 * mana jalur lama punya gap — yaitu tepat di titik jalur lama akan THROW.
 * Tanpa pool (argumen null/undefined/kosong) perilaku lama dipertahankan
 * persis (fail-closed): sumbu tanpa bukti tetap THROW.
 *
 * Pool TIDAK pernah menimpa nilai lama: tiap pemakaian pool terjadi hanya
 * setelah pencarian terpilih + korpus gagal, dan tiap nilai yang dipakai
 * pool tercatat di derivation dengan id nilai pool + brand + sumber
 * DESIGN.md-nya (bukan sekadar "dari pool").
 *
 * Nilai ANGKA dari pool TIDAK dihafal di kode: angka di-parse dari field
 * `value` nilai pool ("Max content ~1280px (homepage/marketing)") lalu
 * DIVERIFIKASI muncul di >= 1 statement brand nilai itu — parse gagal
 * atau verifikasi gagal -> null (fail-closed, jangan tebak angka).
 * Status nilai pool yang dipakai WAJIB 'sourced' (nilai 'fallback-corpus'
 * satu brand, mis. rit-s3-144, tidak memenuhi ambang >= 2 brand).
 */
export function poolAxisValues(directionAxes, axis) {
  const values = directionAxes?.axes?.[axis]?.values;
  return Array.isArray(values) ? values : [];
}

export function poolValueById(directionAxes, axis, id) {
  return poolAxisValues(directionAxes, axis).find((v) => v?.id === id) ?? null;
}

/** brands[] satu nilai pool -> principles[] bentuk derivasi {principle, brand, source}. */
export function poolPrinciples(poolValue) {
  return (poolValue?.brands ?? [])
    .map((b) => ({ principle: b?.statement ?? '', brand: b?.brand ?? '', source: b?.source ?? null }))
    .filter((p) => p.principle && p.brand);
}

/** Statement satu nilai pool yang cocok regex -> matches bentuk searchPrinciples {text, sources}. */
export function poolMatches(directionAxes, axis, id, re) {
  const value = poolValueById(directionAxes, axis, id);
  if (!value || value.status !== 'sourced') return [];
  return poolPrinciples(value)
    .filter((p) => { re.lastIndex = 0; return re.test(p.principle); })
    .map((p) => ({ text: p.principle, sources: [{ brand: p.brand, source: p.source }] }));
}

/** Brand-brand satu nilai pool (untuk konsensus substitute tipografi). */
export function poolValueBrands(directionAxes, axis, id) {
  const value = poolValueById(directionAxes, axis, id);
  if (!value || value.status !== 'sourced') return [];
  return [...new Set((value.brands ?? []).map((b) => b?.brand).filter(Boolean))];
}

/**
 * Angka dari satu nilai pool: parse dari `value` dengan regex penangkap
 * (grup 1 = angka), lalu verifikasi angka yang sama muncul di >= 1
 * statement brand nilai itu (regex yang sama, angka tangkapan sama).
 * Mengembalikan { px, cite } (cite = prinsip statement pertama yang
 * memverifikasi) atau null bila nilai tidak ada / bukan sourced / parse
 * gagal / tidak ada statement yang memverifikasi.
 */
export function poolNumericValue(directionAxes, axis, id, re) {
  const value = poolValueById(directionAxes, axis, id);
  if (!value || value.status !== 'sourced') return null;
  re.lastIndex = 0;
  const m = re.exec(String(value.value ?? ''));
  if (!m) return null;
  const px = Number(m[1]);
  if (!Number.isFinite(px)) return null;
  // Verifikasi: angka yang sama harus muncul di >= 1 statement brand
  // nilai itu — dipindai SEMUA kemunculan angka di statement (bukan
  // hanya yang pertama: "8px rhythm … section 128px" mengandung 128px
  // bukan di awal). Regex global dibuat dari sumber yang sama.
  const cites = poolPrinciples(value);
  const scan = new RegExp(re.source, re.flags.includes('i') ? 'gi' : 'g');
  const verifying = cites.find((c) => {
    scan.lastIndex = 0;
    let sm;
    while ((sm = scan.exec(c.principle)) !== null) {
      if (Number(sm[1]) === px) return true;
    }
    return false;
  });
  if (!verifying) return null;
  return { px, cite: verifying };
}

/**
 * Tangga spacing LY-S3 dari pool: nilai ritme berstatus sourced dengan id
 * rit-s3-* (anggota tangga — bukan nilai yang sekadar menyebut LY-S3 di
 * rule-nya), angkanya di-parse dari `value` + diverifikasi di statement
 * (poolNumericValue), lalu disaring dengan aturan LY-S3 yang SAMA seperti
 * jalur lama (bilangan bulat, kelipatan 8, >= 120px, disepakati >= 2
 * brand). Mengembalikan [{ px, cites }] terurut naik, atau [] bila tidak
 * ada anak tangga yang lolos (fail-closed — tangga parsial lebih buruk
 * daripada tidak ada tangga).
 */
export function poolSpacingLadder(directionAxes) {
  const out = [];
  for (const v of poolAxisValues(directionAxes, 'ritme')) {
    // Anggota tangga ditandai id rit-s3-* (bukan sekadar rule yang
    // menyebut LY-S3: rit-section-96 / rit-base-8 menyebutnya sebagai
    // pembanding, bukan sebagai anak tangga).
    if (v?.status !== 'sourced') continue;
    if (!/^rit-s3-/.test(String(v.id ?? ''))) continue;
    const found = poolNumericValue(directionAxes, 'ritme', v.id, /(\d+)\s*px/);
    if (!found) return [];
    const px = found.px;
    if (!Number.isInteger(px) || px % 8 !== 0 || px < 120) return [];
    if (new Set((v.brands ?? []).map((b) => b?.brand)).size < 2) return [];
    out.push({ px, cites: poolPrinciples(v) });
  }
  out.sort((a, b) => a.px - b.px);
  return out;
}

/**
 * FASE 27 BAGIAN 1 — DERIVASI SEBAGAI PILIHAN DI ANTARA ALTERNATIF.
 *
 * Diagnosis akar konvergensi (13 Des 2026, disetujui user): tiap sumbu
 * adalah argmax deterministik atas konsensus global — brief hampir tidak
 * masuk derivasi, gate mempersempit ruang feasible sampai satu titik, dan
 * aturan memilih titik "paling aman" di dalamnya. Mesin mengoptimasi
 * "lolos semua gate", bukan "bagus". Perbaikannya di sini: tiap sumbu
 * menghasilkan 2-3 KANDIDAT (masing-masing dengan provenance + trade-off
 * tercatat), lalu pemenang dipilih lewat SKOR yang menghitung KECOCOKAN
 * BRIEF sebagai input yang di-skor (bukan gate ya/tidak).
 *
 * ATURAN KERAS (docs/qa/direction-choice.md — definisi formal):
 * (a) Gate TETAP keras: kandidat yang gagal gate keras (kontras < 4,5,
 *     jarak benchmark < ambang, binary denylist, lantai R59) DIKELUARKAN,
 *     bukan di-skor — `scores: null` + `excluded` berisi alasannya.
 * (b) Determinisme: brief + korpus sama -> pemenang sama. Tanpa random.
 *     Urutan kandidat = urutan bukti (terpilih dulu, lalu korpus).
 * (c) Bobot skor (total = 3*briefFit + 2*refSupport + 1*corpusSupport
 *     + 1*gateMargin). Tie-break: total -> briefFit -> refSupport ->
 *     urutan kandidat. briefFit berbobot PALING BESAR agar preferensi
 *     brief yang spesifik bisa mengalahkan konsensus (hijau Kopi menang
 *     atas oxblood airbnb karena briefFit 2 vs 1, walau refSupport 0 vs 2
 *     untuk oxblood di seleksi lama — lihat direction-choice.md).
 * (d) Tiap komponen skor 0-2: briefFit (2 = cocok keluarga warna/kata
 *     spesifik brief, 1 = cocok "hangat" generik saja, 0 = tidak cocok
 *     atau dihindari brief); refSupport (2 = dibawa referensi terpilih
 *     PERTAMA, 1 = dibawa referensi terpilih lain, 0 = korpus saja);
 *     corpusSupport (band jumlah brand korpus: 0 = 0, 1 = 1-4, 2 = >= 5);
 *     gateMargin (band margin DI ATAS lantai gate: kontras/jarak —
 *     0 = mepet lantai, 2 = jauh di atas lantai).
 */
export const CHOICE_WEIGHTS = { briefFit: 3, refSupport: 2, corpusSupport: 1, gateMargin: 1 };

/** Keluarga hue kasar untuk dedup kandidat (bukan untuk brief-fit). */
export function hueFamily(hue) {
  const h = ((hue % 360) + 360) % 360;
  if (h > 330 || h <= 30) return 'red';
  if (h <= 60) return 'orange-brown';
  if (h <= 90) return 'yellow';
  if (h <= 170) return 'green';
  if (h <= 200) return 'teal';
  if (h <= 260) return 'blue';
  return 'purple';
}

/** Apakah hue masuk rentang [lo, hi] (mendukung wrap, mis. 330-20). */
function hueInRange(hue, lo, hi) {
  const h = ((hue % 360) + 360) % 360;
  return lo <= hi ? (h >= lo && h <= hi) : (h >= lo || h <= hi);
}

/**
 * Leksikon kata warna brief -> keluarga hue. UMUM (bukan hardcode satu
 * brief): kata Indonesia + Inggris yang menamai hue. 'specific' menamai
 * hue (hijau, coklat, krem, ...); 'warm' ("hangat") menamai suhu warna
 * (rentang hangat 330-60), bukan hue — hanya bernilai 1 poin (lihat
 * briefFitForHue) agar kata spesifik mengalahkan payung generik.
 */
const BRIEF_COLOR_WORDS = [
  { words: ['hijau', 'daun', 'matcha', 'lumut', 'green', 'leaf'], lo: 80, hi: 170, kind: 'specific' },
  { words: ['coklat', 'cokelat', 'kayu', 'kulit', 'wood', 'leather', 'brown'], lo: 15, hi: 45, kind: 'specific' },
  { words: ['krem', 'cream'], lo: 30, hi: 50, kind: 'specific' },
  { words: ['merah', 'marun', 'maroon', 'oxblood', 'red'], lo: 330, hi: 20, kind: 'specific' },
  { words: ['biru', 'blue'], lo: 200, hi: 260, kind: 'specific' },
  { words: ['kuning', 'emas', 'gold', 'yellow'], lo: 40, hi: 70, kind: 'specific' },
  { words: ['ungu', 'violet', 'purple'], lo: 260, hi: 320, kind: 'specific' },
  { words: ['oranye', 'orange', 'jingga'], lo: 20, hi: 45, kind: 'specific' },
  { words: ['hangat', 'warm'], lo: 330, hi: 60, kind: 'warm' },
];

const hueWordRe = (w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');

/**
 * Parse preferensi warna brief (umum — bukan hardcode satu brief).
 * Field yang dibaca: direction.colorNotes (dipisah "hindari/hindar/
 * jangan" jadi suka vs hindari), direction.feeling, direction.
 * aestheticRisk (hanya suka — kata "neon" di aestheticRisk adalah
 * deskripsi klise yang dihindari, bukan preferensi; ia tidak memetakan
 * ke keluarga hue, jadi tidak pernah terhitung sebagai suka).
 * @returns {{ liked: [{word, lo, hi}], warm: boolean,
 *   avoided: { families: [{word, lo, hi, brightOnly}], neon: boolean, dark: boolean } }}
 */
export function parseBriefColors(brief) {
  const dir = brief?.direction ?? {};
  const colorNotes = String(dir.colorNotes ?? '');
  const parts = colorNotes.split(/hindari|hindar|jangan/i);
  const likedText = [parts[0] ?? '', String(dir.feeling ?? ''), String(dir.aestheticRisk ?? '')].join(' ');
  const avoidedText = parts.slice(1).join(' ');
  const liked = [];
  for (const entry of BRIEF_COLOR_WORDS) {
    if (entry.kind !== 'specific') continue;
    const word = entry.words.find((w) => hueWordRe(w).test(likedText));
    if (word) liked.push({ word, lo: entry.lo, hi: entry.hi });
  }
  const warm = BRIEF_COLOR_WORDS
    .filter((e) => e.kind === 'warm')
    .some((e) => e.words.some((w) => hueWordRe(w).test(likedText)));
  const avoided = { families: [], neon: /\bneon\b/i.test(avoidedText), dark: /\bhitam\b/i.test(avoidedText) };
  const brightOnly = /\bterang\b/i.test(avoidedText);
  for (const entry of BRIEF_COLOR_WORDS) {
    if (entry.kind !== 'specific') continue;
    const word = entry.words.find((w) => hueWordRe(w).test(avoidedText));
    if (word) avoided.families.push({ word, lo: entry.lo, hi: entry.hi, brightOnly });
  }
  return { liked, warm, avoided };
}

/** Apakah hue + lightness/saturasi kandidat masuk keluarga yang dihindari brief. */
function isAvoidedHue(hue, lightness, saturation, avoided) {
  if (!avoided) return false;
  if (avoided.neon && (saturation > 70 || lightness > 65)) return true;
  if (avoided.dark && lightness < 15) return true;
  return (avoided.families ?? []).some((f) => hueInRange(hue, f.lo, f.hi) && (!f.brightOnly || lightness > 55));
}

/**
 * briefFit hue kandidat (0-2): 2 = cocok keluarga warna SPESIFIK yang
 * disukai brief; 1 = cocok "hangat" generik saja (tidak ada keluarga
 * spesifik yang cocok); 0 = tidak cocok, atau masuk keluarga yang
 * dihindari brief (hindari mengalahkan suka — bukan eksklusi: kandidat
 * tetap ada, hanya 0 poin; eksklusi hanya untuk gate keras).
 */
export function briefFitForHue(hue, lightness, saturation, colors) {
  if (!colors) return 0;
  if (isAvoidedHue(hue, lightness, saturation, colors.avoided)) return 0;
  if ((colors.liked ?? []).some((f) => hueInRange(hue, f.lo, f.hi))) return 2;
  if (colors.warm && hueInRange(hue, 330, 60)) return 1;
  return 0;
}

/** Apakah brief menyukai kehangatan (untuk kandidat kanvas): kata "hangat"
 * generik, atau keluarga warna spesifik yang hangat (hue 40 — krem/coklat/
 * kayu/kulit — masuk rentangnya). Hijau saja (tanpa krem/coklat/hangat)
 * TIDAK dihitung menyukai hangat. */
export function briefLikesWarm(colors) {
  if (!colors) return false;
  return colors.warm || (colors.liked ?? []).some((f) => hueInRange(40, f.lo, f.hi));
}

/**
 * Level cue foto di brief (untuk hero/momen): 2 = "foto sebagai bukti/
 * memimpin" (foto adalah pembawa bukti kerja), 1 = foto/galeri/visual
 * disebut, 0 = tidak ada cue foto. Field yang dibaca: feeling,
 * aestheticRisk, loadBearingIdea.
 */
export function briefPhotoCue(brief) {
  const text = [brief?.direction?.feeling, brief?.direction?.aestheticRisk, brief?.direction?.loadBearingIdea]
    .filter(Boolean).join(' ');
  // Tier 2 = foto SEBAGAI BUKTI (bukan sekadar ada foto): "foto sebagai
  // bukti kerja" (Kalimas) maupun "foto seduhan sebagai bukti kerja"
  // (Kopi) — kata benda subjek ("seduhan", "potongan", ...) boleh
  // menyela antara "foto" dan "sebagai bukti" (jendela 30 karakter).
  // Regex awal yang menuntut "foto sebagai bukti" berdampingan gagal
  // pada rumusan Kopi padahal maksudnya sama — diperbaiki 13 Des 2026.
  if (/foto[^.]{0,30}sebagai bukti|foto memimpin|foto sebagai identitas/i.test(text)) return 2;
  if (/foto|galeri|visual/i.test(text)) return 1;
  return 0;
}

/**
 * Level cue cerita di brief (untuk hero): 2 = cerita adalah pembawa
 * (brief mendedikasikan satu section untuk cerita — 'cerita'/'tentang'/
 * 'kisah' di features.sections — atau kata cerita/narasi/kisah/story di
 * feeling/aestheticRisk/loadBearingIdea/thesis), 0 = tidak ada cue
 * cerita. Hanya sisi "suka" yang dibaca — stanceAgainst ("tanpa cerita"
 * sebagai yang dilawan) TIDAK dihitung: itu yang dilawan, bukan yang
 * dibawa. Dipakai editorial-asymmetric: hero split memberi kolom copy
 * untuk cerita, sementara full-bleed-photo memberi seluruh layar untuk
 * foto — brief yang ceritanya pembawa (Kopi: section 'cerita') cocok
 * dengan yang pertama, brief yang fotonya bukti (Kalimas) dengan yang
 * kedua.
 */
export function briefCopyCue(brief) {
  const sections = brief?.features?.sections ?? [];
  if (sections.some((s) => /cerita|tentang|kisah/i.test(String(s)))) return 2;
  const text = [brief?.direction?.feeling, brief?.direction?.aestheticRisk, brief?.direction?.loadBearingIdea, brief?.direction?.thesis]
    .filter(Boolean).join(' ');
  if (/cerita|narasi|kisah|\bstory\b/i.test(text)) return 2;
  return 0;
}

export function corpusBand(count) { return count <= 0 ? 0 : count < 5 ? 1 : 2; }
export function contrastBand(ratio) { return ratio >= 7 ? 2 : ratio >= 5.5 ? 1 : 0; }
export function deltaBand(minDelta) { return minDelta >= 150 ? 2 : minDelta >= 70 ? 1 : 0; }

/**
 * refSupport (0-2): 2 = dibawa referensi terpilih PERTAMA (paling
 * relevan menurut selectReferences), 1 = dibawa referensi terpilih
 * lain, 0 = korpus saja. Primacy ini adalah generalisasi aturan lama
 * ("hue dari primary pertama yang terpilih") menjadi skor — pemenang
 * lama tetap menang bila brief netral.
 */
export function refSupportFor(selected, carriers) {
  if (!carriers?.length) return 0;
  if (selected?.[0] && carriers.includes(selected[0].brand)) return 2;
  if ((selected ?? []).some((s) => carriers.includes(s.brand))) return 1;
  return 0;
}

function totalOf(scores) {
  return CHOICE_WEIGHTS.briefFit * scores.briefFit
    + CHOICE_WEIGHTS.refSupport * scores.refSupport
    + CHOICE_WEIGHTS.corpusSupport * scores.corpusSupport
    + CHOICE_WEIGHTS.gateMargin * scores.gateMargin;
}

/**
 * Pilih pemenang dari kandidat yang sudah di-skor. Kandidat dengan
 * `excluded` (gagal gate keras) TIDAK di-skor dan tidak bisa menang.
 * Tie-break: total -> briefFit -> refSupport -> urutan kandidat.
 * @returns {{ winner: object|null, tieBreak: string|null, scored: Array }}
 *   tieBreak: null bila pemenang menang telak; 'briefFit' | 'refSupport' |
 *   'candidate-order' bila seri total dan diputus kriteria itu.
 */
export function scoreCandidates(candidates) {
  const scored = (candidates ?? [])
    .map((c, i) => ({ ...c, _index: i, total: c.excluded ? null : totalOf(c.scores) }))
    .filter((c) => !c.excluded);
  scored.sort((a, b) => (b.total - a.total)
    || (b.scores.briefFit - a.scores.briefFit)
    || (b.scores.refSupport - a.scores.refSupport)
    || (a._index - b._index));
  if (scored.length === 0) return { winner: null, tieBreak: null, scored: [] };
  const winner = scored[0];
  const runnerUp = scored[1];
  let tieBreak = null;
  if (runnerUp && runnerUp.total === winner.total) {
    if (winner.scores.briefFit > runnerUp.scores.briefFit) tieBreak = 'briefFit';
    else if (winner.scores.refSupport > runnerUp.scores.refSupport) tieBreak = 'refSupport';
    else tieBreak = 'candidate-order';
  }
  const clean = scored.map(({ _index, ...rest }) => rest);
  const { _index, ...winnerClean } = winner;
  return { winner: winnerClean, tieBreak, scored: clean };
}

/**
 * Sintesis hex aksen dari hue + penggelapan berbasis kontras (PL-CAL).
 * Mulai S55/L38 (kalibrasi starbucks tier rule yang lama); bila putih
 * di atasnya < 4,5, turunkan lightness 2 poin sampai lolos (batas L=20).
 * Hue hijau inherently lebih terang pada lightness yang sama — hijau
 * sintetis L38 (kontras 3,66-3,81) HARUS digelapkan (L34/L32) untuk
 * lolos gate; merah/biru lolos di L38 tanpa penggelapan. Aturannya umum
 * (berlaku untuk semua hue), bukan hardcode hijau.
 * @returns {{ hex, lightness, darkened, contrast } | null} — null bila
 *   tetap gagal di L=20: kandidat DIKELUARKAN, bukan dipaksa.
 */
export function synthesizeAccentHex(hue, { saturation = 55, lightness = 38 } = {}) {
  let L = lightness;
  while (L >= 20) {
    const hex = hslToHex(hue, saturation, L);
    const ratio = contrastRatio('#FFFFFF', hex) ?? 0;
    if (ratio >= 4.5) return { hex, lightness: L, darkened: L < lightness, contrast: ratio };
    L -= 2;
  }
  return null;
}

/** Jumlah primary kromatik korpus per keluarga hue (bukan hafalan). */
function corpusFamilyCounts(brandsData) {
  const counts = {};
  for (const rec of brandsData?.brands ?? []) {
    const role = brandPaletteRole(brandsData, rec.brand, 'primary');
    if (role?.hex && isChromatic(role.hex)) {
      const f = hueFamily(hexHue(role.hex));
      counts[f] = (counts[f] ?? 0) + 1;
    }
  }
  return counts;
}

/** Referensi terpilih yang membawa keluarga hue ini (role primary/accent* kromatik). */
function selectedFamilyCarriers(selected, brandsData, family) {
  const carriers = [];
  for (const ref of selected ?? []) {
    const hit = (brandRoles(brandsData, ref.brand) ?? []).find((r) =>
      (r.name === 'primary' || /^accent/i.test(r.name ?? '')) && r?.hex && isChromatic(r.hex)
      && hueFamily(hexHue(r.hex)) === family);
    if (hit) carriers.push(ref.brand);
  }
  return carriers;
}

/**
 * Bukti hue pertama untuk satu keluarga: referensi terpilih dulu
 * (urutan seleksi; primary didahulukan atas accent* di tiap brand),
 * lalu korpus dalam urutan file. Mengembalikan {hue, tier, brand, via, hex}.
 */
function hueEvidenceForFamily(family, selected, brandsData) {
  const scan = (pool, tier) => {
    for (const ref of pool) {
      const roles = brandRoles(brandsData, ref.brand) ?? [];
      for (const pred of [(r) => r.name === 'primary', (r) => /^accent/i.test(r.name ?? '')]) {
        const role = roles.find((r) => pred(r) && r?.hex && isChromatic(r.hex) && hueFamily(hexHue(r.hex)) === family);
        if (role) return { hue: hexHue(role.hex), tier, brand: ref.brand, via: role.name, hex: role.hex };
      }
    }
    return null;
  };
  return scan(selected ?? [], 'selected')
    ?? scan((brandsData?.brands ?? []).map((b) => ({ brand: b.brand })), 'corpus');
}

/** Keluarga hue kandidat aksen: dari terpilih dulu (urutan seleksi), lalu korpus (urutan file) — maks 3. */
function accentCandidateFamilies(selected, brandsData) {
  const fams = [];
  const push = (f) => { if (!fams.includes(f)) fams.push(f); };
  for (const ref of selected ?? []) {
    for (const r of brandRoles(brandsData, ref.brand) ?? []) {
      if ((r.name === 'primary' || /^accent/i.test(r.name ?? '')) && r?.hex && isChromatic(r.hex)) {
        push(hueFamily(hexHue(r.hex)));
      }
    }
    if (fams.length >= 3) break;
  }
  if (fams.length < 3) {
    for (const rec of brandsData?.brands ?? []) {
      for (const r of brandRoles(brandsData, rec.brand) ?? []) {
        if ((r.name === 'primary' || /^accent/i.test(r.name ?? '')) && r?.hex && isChromatic(r.hex)) {
          push(hueFamily(hexHue(r.hex)));
        }
      }
      if (fams.length >= 3) break;
    }
  }
  return fams.slice(0, 3);
}

/**
 * Kandidat aksen (palet): satu kandidat per keluarga hue (maks 3).
 * Tiap kandidat: bukti hue pertama keluarga itu (terpilih dulu, lalu
 * korpus) -> disintesis PL-CAL (S55/L38, digelapkan bila kontras < 4,5)
 * -> diuji gate keras: kontras putih-di-atas >= 4,5, jarak benchmark
 * >= 50 (tiap benchmark), dan palet penuhnya tidak sama dengan palet
 * katalog mana pun (banding hex). Gagal gate -> `excluded` + `scores:
 * null` (DIKELUARKAN, bukan di-skor). Lolos -> di-skor (briefFit dari
 * warna brief, refSupport dari carrier terpilih, corpusSupport dari
 * hitungan primary kromatik korpus, gateMargin = min(band kontras,
 * band jarak benchmark)).
 * @param {object} args.fixedHexes — {ground, band, canvas, muted, field}
 *   (token non-aksen, sudah final) untuk cek kesamaan katalog.
 */
export function buildAccentCandidates({ selected, brandsData, benchmarks = [], briefColors }) {
  const families = accentCandidateFamilies(selected, brandsData);
  const counts = corpusFamilyCounts(brandsData);
  return families.map((family) => {
    const ev = hueEvidenceForFamily(family, selected, brandsData);
    const carriers = selectedFamilyCarriers(selected, brandsData, family);
    const base = {
      id: `accent-${family}`, hue: ev.hue, family, tier: ev.tier,
      sourceBrand: ev.brand, via: ev.via, sourceHex: ev.hex,
      carriers, corpusCount: counts[family] ?? 0,
    };
    const synth = synthesizeAccentHex(ev.hue);
    if (!synth) {
      return { ...base, hex: null, lightness: null, darkened: false, contrast: null, minBenchmarkDelta: null, scores: null, total: null, excluded: `kontras putih-di-atas < 4,5 bahkan setelah digelapkan sampai L=20 (hue ${ev.hue}, S55) — kandidat DIKELUARKAN, bukan dipaksa` };
    }
    const deltas = (benchmarks ?? []).map((bm) => {
      const sig = (bm.tokens ?? []).find((t) => /signal|accent|amber|orange|gold|primary/i.test(t.name) || /signal|accent/i.test(t.role ?? ''));
      return sig ? { benchmark: bm.name, signalHex: sig.hex, delta: hexDelta(synth.hex, sig.hex) } : null;
    }).filter(Boolean);
    const minDelta = deltas.length > 0 ? Math.min(...deltas.map((d) => d.delta)) : null;
    if (minDelta !== null && minDelta < BENCHMARK_DISTANCE.primaryMinDelta) {
      return { ...base, hex: synth.hex, lightness: synth.lightness, darkened: synth.darkened, contrast: synth.contrast, minBenchmarkDelta: minDelta, benchmarkDeltas: deltas, scores: null, total: null, excluded: `jarak benchmark ${minDelta} < ${BENCHMARK_DISTANCE.primaryMinDelta} (aksen ${synth.hex} terlalu dekat dengan aksen benchmark) — kandidat DIKELUARKAN` };
    }
    // KOLISI KATALOG TIDAK dieksklusi di sini — sengaja. Aturan berdiri
    // (Fase 24 A1): palet turunan yang hex-nya SAMA PERSIS dengan katalog
    // harus THROW di verifikasi palet (bukan diam-diam diganti aksennya)
    // — kolisi itu sinyal bahwa derivasi tidak distinct, operator harus
    // tahu; eksklusi di sini pernah menutupi sinyal itu (test katalog
    // rename gagal: derivasi beralih aksen, verifikasi tak lagi match).
    const scores = {
      briefFit: briefFitForHue(ev.hue, synth.lightness, 55, briefColors),
      refSupport: refSupportFor(selected, carriers),
      corpusSupport: corpusBand(counts[family] ?? 0),
      gateMargin: minDelta === null ? contrastBand(synth.contrast) : Math.min(contrastBand(synth.contrast), deltaBand(minDelta)),
    };
    return { ...base, hex: synth.hex, lightness: synth.lightness, darkened: synth.darkened, contrast: synth.contrast, minBenchmarkDelta: minDelta, benchmarkDeltas: deltas, scores, total: totalOf(scores) };
  });
}

/**
 * Kandidat kanvas: tiga postur dari bukti yang sama.
 * - warm-cream #F2E9D9: sintesis PALETTE_SYNTHESIS.canvas (starbucks
 *   warm cream + brief "hangat") — dieksklusi gate binary cream-palette
 *   (tint R-B=25 > 4, probed 13 Des 2026).
 * - warm-off-white #E9E9E7: warm cream yang digeser PL-G1 (binary +
 *   jarak benchmark) — pemenang lama, kehangatan tinggal jejak (R-B=2).
 * - pure-white #FFFFFF: kanvas airbnb/apple (default page floor).
 * Gate keras per kandidat: tint R-B <= 4, jarak canvas benchmark >= 20,
 * kontras ground/canvas + muted/canvas >= 4,5. briefFit: 2/1/0 sesuai
 * jejak kehangatan bila brief menyukai hangat (kalau tidak, 0 semua).
 * refSupport SAMA untuk ketiganya (postur "kanvas terang" yang sama —
 * dibawa prinsip light terpilih); corpusSupport dari hitungan brand
 * korpus (warm-cream: prinsip WARM_RE; putih: role canvas #ffffff).
 */
export function buildCanvasCandidates({ selected, principles, corpusPrinciples, brandsData, benchmarks = [], briefColors }) {
  const warmLiked = briefLikesWarm(briefColors);
  const lightCarriers = [];
  for (const ref of selected ?? []) {
    const hasLight = (principles ?? []).some((p) =>
      (p.sources ?? []).some((s) => s.brand === ref.brand)
      && (/90% white \+ ink/i.test(p.principle ?? '') || /alternate light\/dark full-bleed tiles/i.test(p.principle ?? '')));
    if (hasLight) lightCarriers.push(ref.brand);
  }
  const warmCorpusBrands = new Set(
    matchingPrinciples(corpusPrinciples, /cream canvas|warm-tinted canvas|warm editorial canvas|warm-cream chrome/i)
      .flatMap((m) => (m.sources ?? []).map((s) => s.brand)),
  );
  const whiteCorpusCount = (brandsData?.brands ?? []).filter((b) =>
    (b.palette?.roles ?? []).some((r) => String(r.name ?? '').toLowerCase() === 'canvas' && String(r.hex ?? '').toUpperCase() === '#FFFFFF')).length;
  const groundHex = hslToHex(...PALETTE_SYNTHESIS.ground.hsl);
  const mutedHex = hslToHex(...PALETTE_SYNTHESIS.muted.hsl);
  const defs = [
    { id: 'canvas-warm-cream', hex: hslToHex(...PALETTE_SYNTHESIS.canvas.hsl), provenance: 'sintesis PALETTE_SYNTHESIS.canvas (starbucks warm cream + brief "hangat")', briefFit: warmLiked ? 2 : 0, corpusCount: warmCorpusBrands.size },
    { id: 'canvas-warm-off-white', hex: '#E9E9E7', provenance: 'warm cream digeser PL-G1 (binary cream-palette + jarak benchmark) — kehangatan tinggal jejak (tint R-B=2)', briefFit: warmLiked ? 1 : 0, corpusCount: warmCorpusBrands.size },
    { id: 'canvas-pure-white', hex: '#FFFFFF', provenance: 'airbnb/apple canvas #ffffff ("default page floor")', briefFit: 0, corpusCount: whiteCorpusCount },
  ];
  return defs.map((d) => {
    const tint = parseInt(d.hex.slice(1, 3), 16) - parseInt(d.hex.slice(5, 7), 16);
    const paperDeltas = (benchmarks ?? []).map((bm) => {
      const paper = (bm.tokens ?? []).find((t) => /paper|canvas|bg/i.test(t.name));
      return paper ? { benchmark: bm.name, paperHex: paper.hex, delta: hexDelta(d.hex, paper.hex) } : null;
    }).filter(Boolean);
    const minPaperDelta = paperDeltas.length > 0 ? Math.min(...paperDeltas.map((x) => x.delta)) : null;
    const contrastGround = contrastRatio(groundHex, d.hex) ?? 0;
    const contrastMuted = contrastRatio(mutedHex, d.hex) ?? 0;
    const minContrast = Math.min(contrastGround, contrastMuted);
    const base = { ...d, tint, carriers: lightCarriers, minBenchmarkDelta: minPaperDelta, paperDeltas, contrastGround, contrastMuted };
    if (tint > 4) {
      return { ...base, scores: null, total: null, excluded: `binary cream-palette: tint hangat R-B=${tint} > 4 (probed 13 Des 2026: #F2E9D9 FAIL) — kandidat DIKELUARKAN` };
    }
    if (minPaperDelta !== null && minPaperDelta < BENCHMARK_DISTANCE.canvasMinDelta) {
      return { ...base, scores: null, total: null, excluded: `jarak canvas benchmark ${minPaperDelta} < ${BENCHMARK_DISTANCE.canvasMinDelta} — kandidat DIKELUARKAN` };
    }
    if (minContrast < 4.5) {
      return { ...base, scores: null, total: null, excluded: `kontras kanvas ${minContrast.toFixed(2)} < 4,5 (ground ${contrastGround.toFixed(2)} / muted ${contrastMuted.toFixed(2)}) — kandidat DIKELUARKAN` };
    }
    const scores = {
      briefFit: d.briefFit,
      refSupport: refSupportFor(selected, lightCarriers),
      corpusSupport: corpusBand(d.corpusCount),
      gateMargin: minPaperDelta === null ? contrastBand(minContrast) : Math.min(contrastBand(minContrast), deltaBand(minPaperDelta)),
    };
    return { ...base, scores, total: totalOf(scores) };
  });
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
 * FASE 27 BAGIAN 4 — SLOT DEAL BARU: anatomi / motion / densitas.
 *
 * Nilai dari pool tambang data/direction-axes.json di mana sourced; gap
 * dideklarasikan di mana tidak ada nilai (jangan mengarang). HANYA bila
 * directionAxes dimuat: tanpa pool, slot TIDAK ADA di deal (bukan null,
 * bukan default) — bentuk deal v1 dipertahankan persis dan sumbu-sumbu
 * itu tetap gap di axisCoverage (perilaku lama).
 *
 * Tiap sub-sumbu yang punya >= 2 nilai pool sourced dipilih lewat skor
 * kandidat yang SAMA dengan sumbu lama (briefFit/refSupport/
 * corpusSupport/gateMargin): briefFit 0 semua di sini (tidak ada brief
 * yang menyebut bentuk komponen/motion/densitas); gateMargin 0 (tidak
 * ada gate kontras/jarak untuk sub-sumbu ini); pemenang diputus
 * refSupport + corpusSupport + urutan kandidat. corpusSupport dihitung
 * dari brand yang DILIST di nilai pool (bukti yang dikutip), bukan dari
 * angka total di rule tambang (klaim yang tidak diverifikasi ulang di
 * sini). Sub-sumbu dengan satu nilai sourced tercatat sebagai kandidat
 * tunggal. Nilai fallback-corpus / default-flagged TIDAK dipakai sebagai
 * nilai slot — dicatat sebagai gap di notes (durasi motion, anggaran
 * signal/kata densitas, kanon ADES 550ms).
 *
 * @returns {{ anatomy, motion, density, derivation } | null} — null bila
 *   directionAxes tidak dimuat (slot tidak ada, bukan karangan).
 * @throws bila nilai pool yang dibutuhkan tidak ada / bukan sourced.
 */
function deriveDealSlots({ selected, directionAxes, brief }) {
  if (!directionAxes) return null;
  const need = (axis, id) => {
    const v = poolValueById(directionAxes, axis, id);
    if (!v || v.status !== 'sourced') {
      throw new Error(`reference-deal: nilai pool ${axis}/${id} tidak ada atau bukan sourced — slot deal tidak bisa diturunkan (jangan mengarang)`);
    }
    return v;
  };
  const subChoice = (axis, ids) => {
    const options = ids.map((id) => {
      const v = need(axis, id);
      const brands = (v.brands ?? []).map((b) => b.brand).filter(Boolean);
      const carriers = brands.filter((b) => (selected ?? []).some((s) => s.brand === b));
      const scores = {
        briefFit: 0,
        refSupport: refSupportFor(selected, carriers),
        corpusSupport: corpusBand(brands.length),
        gateMargin: 0,
      };
      return { id, value: v.value, rule: v.rule, brands, carriers, corpusCount: brands.length, principles: poolPrinciples(v), scores, total: totalOf(scores) };
    });
    const { winner, tieBreak } = scoreCandidates(options);
    if (!winner) throw new Error(`reference-deal: tidak ada kandidat sub-sumbu ${axis}/${ids.join(',')} yang lolos — slot deal tidak bisa diturunkan`);
    return { options, winner, tieBreak };
  };
  const selectedBrands = new Set((selected ?? []).map((s) => s.brand));

  // ---- Anatomi -----------------------------------------------------------
  const btnRadius = subChoice('anatomi', ['ana-btn-primary-pill', 'ana-btn-primary-r8']);
  // Padding tombol: SATU nilai pool (ana-btn-primary-pad) memuat dua
  // varian — dipisah per padding yang tertera di statement tiap brand
  // (data-driven, bukan hardcode): 12px 24px (anthropic/binance) vs
  // 8px 16px (ghost/sanity). Urutan: jumlah brand menurun, lalu padding.
  const padValue = need('anatomi', 'ana-btn-primary-pad');
  const padGroups = new Map();
  for (const b of padValue.brands ?? []) {
    const m = /padding (\d+px \d+px)/.exec(b.statement ?? '');
    if (!m) continue;
    if (!padGroups.has(m[1])) padGroups.set(m[1], []);
    padGroups.get(m[1]).push(b);
  }
  const padOptions = [...padGroups.entries()]
    .sort((a, b) => (b[1].length - a[1].length) || (a[0] < b[0] ? -1 : 1))
    .map(([padding, brands]) => {
      const carriers = brands.map((b) => b.brand).filter((b) => selectedBrands.has(b));
      const scores = { briefFit: 0, refSupport: refSupportFor(selected, carriers), corpusSupport: corpusBand(brands.length), gateMargin: 0 };
      return { id: `ana-btn-primary-pad-${padding.replace('px ', 'x').replace('px', '')}`, value: `Button-primary padding ${padding}`, rule: padValue.rule, brands: brands.map((b) => b.brand), carriers, corpusCount: brands.length, principles: brands.map((b) => ({ principle: b.statement, brand: b.brand, source: b.source })), scores, total: totalOf(scores) };
    });
  if (padOptions.length === 0) throw new Error('reference-deal: nilai pool anatomi/ana-btn-primary-pad tidak membawa padding yang bisa diparse dari statement — slot deal tidak bisa diturunkan');
  const padChoice = scoreCandidates(padOptions);
  const btnPadding = { options: padOptions, winner: padChoice.winner, tieBreak: padChoice.tieBreak };
  const cardRadius = subChoice('anatomi', ['ana-card-r12', 'ana-card-r16', 'ana-card-r0']);
  const inputRadius = subChoice('anatomi', ['ana-input-r8', 'ana-input-r0']);
  const shadow = subChoice('anatomi', ['ana-shadow-one-tier']);
  const divider = subChoice('anatomi', ['ana-hairline-not-shadow']);
  const parseRadius = (value, fallback) => {
    const m = /radius (\d+|9999)/i.exec(String(value ?? ''));
    if (m) return Number(m[1]);
    const m2 = /radius (pill)/i.exec(String(value ?? ''));
    if (m2) return 9999;
    return fallback;
  };
  const anatomy = {
    button: {
      radiusPx: btnRadius.winner.id === 'ana-btn-primary-pill' ? 9999 : parseRadius(btnRadius.winner.value, 8),
      radius: btnRadius.winner.id === 'ana-btn-primary-pill' ? 'pill' : `${parseRadius(btnRadius.winner.value, 8)}px`,
      padding: btnPadding.winner.value.replace(/^Button-primary padding /, ''),
    },
    card: { radiusPx: parseRadius(cardRadius.winner.value, 12) },
    input: { radiusPx: parseRadius(inputRadius.winner.value, 8) },
    shadow: shadow.winner.id === 'ana-shadow-one-tier' ? 'one-tier' : shadow.winner.id,
    divider: divider.winner.id === 'ana-hairline-not-shadow' ? 'hairline' : divider.winner.id,
    source: 'reference-deal.mjs (pool direction-axes.json, sumbu anatomi — Fase 27)',
  };

  // ---- Motion ------------------------------------------------------------
  const hover = subChoice('motion', ['mot-hover-color-only']);
  const scrollPacing = subChoice('motion', ['mot-scroll-pacing-bands']);
  // Marquee: nilai pool trust-only ADA (sourced) tapi brief kedua proof
  // melarang marquee (mustNotDo) — trust-only dieksklusi veto brief
  // (bukan gate keras), pemenangnya 'none'. Bila brief tidak melarang,
  // trust-only ikut di-skor (briefFit 0, corpus 4 brand -> band 1).
  const forbidsMarquee = /marquee/i.test(String(brief?.direction?.mustNotDo ?? ''));
  const marqueeValue = need('motion', 'mot-marquee-trust-only');
  const marqueeBrands = (marqueeValue.brands ?? []).map((b) => b.brand).filter(Boolean);
  const marqueeCarriers = marqueeBrands.filter((b) => selectedBrands.has(b));
  const marqueeOptions = [
    forbidsMarquee
      ? { id: 'mot-marquee-trust-only', value: marqueeValue.value, rule: marqueeValue.rule, brands: marqueeBrands, carriers: marqueeCarriers, corpusCount: marqueeBrands.length, principles: poolPrinciples(marqueeValue), scores: null, total: null, excluded: 'brief mustNotDo: jangan marquee — nilai pool tidak dipakai (veto brief, bukan gate keras)' }
      : { id: 'mot-marquee-trust-only', value: marqueeValue.value, rule: marqueeValue.rule, brands: marqueeBrands, carriers: marqueeCarriers, corpusCount: marqueeBrands.length, principles: poolPrinciples(marqueeValue), scores: { briefFit: 0, refSupport: refSupportFor(selected, marqueeCarriers), corpusSupport: corpusBand(marqueeBrands.length), gateMargin: 0 }, total: null },
    { id: 'marquee-none', value: 'Tanpa marquee', rule: 'Tidak ada marquee di halaman (bukan pola referensi yang dipakai deal ini)', brands: [], carriers: [], corpusCount: 0, principles: [], scores: { briefFit: forbidsMarquee ? 2 : 0, refSupport: 0, corpusSupport: 0, gateMargin: 0 }, total: null },
  ].map((o) => (o.scores ? { ...o, total: totalOf(o.scores) } : o));
  const marqueeChoice = scoreCandidates(marqueeOptions);
  if (!marqueeChoice.winner) throw new Error('reference-deal: tidak ada kandidat marquee yang lolos — slot motion tidak bisa diturunkan');
  const marquee = { options: marqueeOptions, winner: marqueeChoice.winner, tieBreak: marqueeChoice.tieBreak };
  const motion = {
    hover: hover.winner.id === 'mot-hover-color-only' ? 'color-only' : hover.winner.id,
    scrollPacing: scrollPacing.winner.id === 'mot-scroll-pacing-bands' ? 'bands' : scrollPacing.winner.id,
    marquee: marqueeChoice.winner.id === 'marquee-none' ? 'none' : 'trust-only',
    durationMs: null,
    source: 'reference-deal.mjs (pool direction-axes.json, sumbu motion — Fase 27)',
  };

  // ---- Densitas ----------------------------------------------------------
  const accent = subChoice('densitas', ['den-one-accent-scarce']);
  const rhythm = subChoice('densitas', ['den-tight-inside-generous-between']);
  const cardGap = subChoice('densitas', ['den-card-gap-8-16']);
  const density = {
    accent: accent.winner.id === 'den-one-accent-scarce' ? 'one-accent-scarce' : accent.winner.id,
    rhythm: rhythm.winner.id === 'den-tight-inside-generous-between' ? 'tight-inside-generous-between' : rhythm.winner.id,
    cardGapPx: cardGap.winner.id === 'den-card-gap-8-16' ? '8-16' : cardGap.winner.id,
    signalBudget: null,
    source: 'reference-deal.mjs (pool direction-axes.json, sumbu densitas — Fase 27)',
  };

  const subEntries = (choices) => choices.map(({ subAxis, picked }) => ({
    subAxis, winner: picked.winner.id, tieBreak: picked.tieBreak,
    candidates: picked.options,
  }));
  const derivation = [
    {
      axis: 'anatomy',
      value: `button ${anatomy.button.radius} ${anatomy.button.radiusPx}px / ${anatomy.button.padding}; card ${anatomy.card.radiusPx}px; input ${anatomy.input.radiusPx}px; shadow ${anatomy.shadow}; divider ${anatomy.divider}`,
      rule: 'AN-1/2/3/4/5: sistem radius + shadow + divider dari nilai pool anatomi (sourced); sub-sumbu dipilih lewat skor kandidat yang sama (briefFit 0 — brief tidak menyebut bentuk komponen; pemenang diputus refSupport + corpusSupport + urutan kandidat)',
      principles: [...btnRadius.winner.principles, ...btnPadding.winner.principles, ...cardRadius.winner.principles, ...inputRadius.winner.principles, ...shadow.winner.principles, ...divider.winner.principles],
      notes: [
        `POOL direction-axes.json: button ${btnRadius.winner.id}; padding ${btnPadding.winner.id}; card ${cardRadius.winner.id}; input ${inputRadius.winner.id}; shadow ${shadow.winner.id}; divider ${divider.winner.id} — nilai pool anatomi (sourced)`,
        `button: ${anatomy.button.radius} ${anatomy.button.radiusPx}px menang atas ${btnRadius.options.filter((o) => o.id !== btnRadius.winner.id).map((o) => o.id.replace('ana-btn-primary-', '')).join(', ') || '(tidak ada runner-up)'} (lihat candidates)`,
        `card: ${anatomy.card.radiusPx}px; input: ${anatomy.input.radiusPx}px; shadow: ${anatomy.shadow}; divider: ${anatomy.divider}`,
        'gap: bentuk harga price-board vs ledger — tidak ada prinsip yang membedakan (pool gap ANA, C-08)',
        'gap: taksonomi cardKind — bukan keputusan desain referensi (pool gap ANA, U-05)',
      ],
      candidates: subEntries([
        { subAxis: 'button-radius', picked: btnRadius },
        { subAxis: 'button-padding', picked: btnPadding },
        { subAxis: 'card-radius', picked: cardRadius },
        { subAxis: 'input-radius', picked: inputRadius },
        { subAxis: 'shadow', picked: shadow },
        { subAxis: 'divider', picked: divider },
      ]),
      choice: { winner: `button ${anatomy.button.radius} ${anatomy.button.radiusPx}px / ${anatomy.button.padding}; card ${anatomy.card.radiusPx}px; input ${anatomy.input.radiusPx}px; shadow ${anatomy.shadow}; divider ${anatomy.divider}`, tieBreak: null, weights: { ...CHOICE_WEIGHTS } },
    },
    {
      axis: 'motion',
      value: `hover ${motion.hover}; scroll pacing ${motion.scrollPacing}; marquee ${motion.marquee}; durationMs null (gap)`,
      rule: 'MO-1/2: hover color-only + scroll pacing via band dari nilai pool motion (sourced); marquee none (brief mustNotDo); durasi/easing GAP (hanya 1 brand) — tidak dikarang',
      principles: [...hover.winner.principles, ...scrollPacing.winner.principles],
      notes: [
        `POOL direction-axes.json: hover ${hover.winner.id}; scroll ${scrollPacing.winner.id}; marquee ${marquee.winner.id} (nilai pool mot-marquee-trust-only diveto brief) — nilai pool motion (sourced)`,
        'hover color-only (lamborghini+cal+tesla); scroll pacing via band (docker+oura)',
        'marquee: none (brief mustNotDo: jangan marquee — nilai pool mot-marquee-trust-only tidak dipakai)',
        'gap: angka durasi/easing motion — satu-satunya angka (tesla 0.33s, mot-transition-033) hanya 1 brand (fallback-corpus), tidak dipakai sebagai nilai sourced',
        'gap: kanon ADES 550ms (mot-kanon-550) adalah default-flagged internal, BUKAN turunan referensi — tidak dimasukkan ke deal',
        'gap: pin sebagai pola umum (mot-pin-scroll-media, 1 brand retool, fallback-corpus) — bukan slot deal',
      ],
      candidates: subEntries([
        { subAxis: 'hover', picked: hover },
        { subAxis: 'scroll-pacing', picked: scrollPacing },
        { subAxis: 'marquee', picked: marquee },
      ]),
      choice: { winner: `hover ${motion.hover}; scroll pacing ${motion.scrollPacing}; marquee ${motion.marquee}`, tieBreak: null, weights: { ...CHOICE_WEIGHTS } },
    },
    {
      axis: 'density',
      value: `accent ${density.accent}; rhythm ${density.rhythm}; card gap ${density.cardGapPx}px (dense areas); signalBudget null (gap)`,
      rule: 'DE-1/2/3: accent-discipline + tight-inside-generous-between + card-gap dense dari nilai pool densitas (sourced); angka anggaran signal/kata GAP — tidak dikarang',
      principles: [...accent.winner.principles, ...rhythm.winner.principles, ...cardGap.winner.principles],
      notes: [
        `POOL direction-axes.json: accent ${accent.winner.id}; rhythm ${rhythm.winner.id}; card gap ${cardGap.winner.id} — nilai pool densitas (sourced)`,
        'accent one-accent-scarce (airbnb+apple+binance); rhythm tight-inside-generous-between (openai+gitlab+nerdwallet+vercel); card gap 8-16px di area dense (aljazeera+pinterest+mydealz+airbnb)',
        'gap: angka anggaran elemen signal (6 atau angka apa pun) — accent-discipline menopang ADANYA anggaran, bukan angkanya (pool gap DEN, C-11/D3)',
        'gap: anggaran kata per section (F11w 80 kata) — 0 hit di korpus (pool gap DEN, F11w)',
      ],
      candidates: subEntries([
        { subAxis: 'accent', picked: accent },
        { subAxis: 'rhythm', picked: rhythm },
        { subAxis: 'card-gap', picked: cardGap },
      ]),
      choice: { winner: `accent ${density.accent}; rhythm ${density.rhythm}; card gap ${density.cardGapPx}px`, tieBreak: null, weights: { ...CHOICE_WEIGHTS } },
    },
  ];
  return { anatomy, motion, density, derivation };
}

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
export function deriveLayout({ selected, principles, brief, brandsData, referenceIndex, directionAxes = null }) {
  const derivation = [];
  const corpusPrinciples = referenceIndex ? corpusPrinciplesFromIndex(referenceIndex) : [];
  const allRefs = allBrandRefs(brandsData);
  // POOL (Fase 26): catatan nilai yang dipakai dari pool tambang — tiap
  // entri berawalan 'POOL direction-axes.json: ' agar board/gate melihat
  // sumbernya tanpa membaca tiap sumbu (paralel dengan fallbackNotes di
  // deriveDeal). Pool HANYA diisi di titik jalur lama gagal (di bawah);
  // Kalimas tidak pernah menyentuh array ini (jalur lama menang semua).
  const poolNotes = [];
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
  // POOL tier (Fase 26): terpilih + korpus sama-sama kosong -> ritme dari
  // nilai pool kom-alternating-bands (aturan berdiri LY-C1, sourced).
  // Pool tidak mengubah nilai: urutan section tetap dari brief; yang
  // diisi pool hanya BUKTI ritmenya (prinsip + provenance).
  let rhythmPool = false;
  if (alternatingLayout.length === 0 && rhythmCites.length === 0) {
    const poolRhythm = poolPrinciples(poolValueById(directionAxes, 'komposisi', 'kom-alternating-bands'));
    if (poolRhythm.length > 0) {
      rhythmCites = poolRhythm;
      rhythmPool = true;
      poolNotes.push(`ritme: POOL direction-axes.json (kom-alternating-bands — ${poolRhythm.map((c) => c.brand).join(' + ')}) — referensi terpilih maupun korpus tidak membawa prinsip/pattern ritme band selang-seling`);
    }
  }
  if (alternatingLayout.length === 0 && rhythmCites.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip/pattern ritme band selang-seling dari referensi terpilih, korpus, maupun pool tambang — tidak bisa menurunkan komposisi');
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
    notes: ['Hero band light + full-bleed-photo (airbnb: photography carries weight; apple: full-bleed tiles ~one viewport each)', 'Footer band light (parchment) mengikuti ritme apple "light hero → dark tile → … → parchment footer"', ...(rhythmFallback ? ['LY-FALLBACK lintas-korpus: referensi terpilih tidak membawa prinsip/pattern ritme band selang-seling — ritme diturunkan dari pola korpus (aturan sama, kumpulan lebih luas)'] : []), ...(rhythmPool ? ['POOL direction-axes.json: ritme band dari kom-alternating-bands (LY-C1, sourced) — referensi terpilih maupun korpus tidak membawa prinsip/pattern ritme'] : [])],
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
  // POOL tier (Fase 26): tidak ada pola homepage di terpilih maupun korpus
  // -> lebar dari nilai pool grd-max-1280 (homepage/marketing, LY-G,
  // sourced). Angka di-parse dari pool + diverifikasi di statement
  // (poolNumericValue); gagal parse/verifikasi -> null -> THROW di bawah.
  let widthPool = false;
  if (!widthFound) {
    const poolWidth = poolNumericValue(directionAxes, 'grid', 'grd-max-1280', /(\d+)\s*px/);
    if (poolWidth) {
      widthFound = { px: poolWidth.px, cite: poolWidth.cite };
      widthPool = true;
      poolNotes.push(`grid: POOL direction-axes.json (grd-max-1280 — lebar konten ${poolWidth.px}px) — referensi terpilih maupun korpus tidak membawa layoutPattern "max content …px homepage"`);
    }
  }
  if (!widthFound) {
    throw new Error('reference-deal: tidak ada layoutPattern "max content …px homepage" di referensi terpilih, korpus, maupun pool tambang — tidak bisa menurunkan lebar konten grid');
  }
  let contentMaxWidthPx = widthFound.px;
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
  // POOL tier (Fase 26): tidak ada pola grid di terpilih maupun korpus ->
  // kolom dari nilai pool grd-6-col (LY-G, sourced). Angka di-parse dari
  // pool + diverifikasi di statement; gagal -> THROW di bawah.
  let columnsPool = false;
  if (columns === null) {
    const poolCols = poolNumericValue(directionAxes, 'grid', 'grd-6-col', /(\d+)-column/);
    if (poolCols) {
      columns = poolCols.px;
      columnsCite = poolCols.cite;
      columnsPool = true;
      poolNotes.push(`grid: POOL direction-axes.json (grd-6-col — kolom ${poolCols.px}) — referensi terpilih maupun korpus tidak membawa layoutPattern grid "<n>-column"`);
    }
  }
  if (columns === null) {
    throw new Error('reference-deal: tidak ada layoutPattern grid "<n>-column" di referensi terpilih, korpus, maupun pool tambang — tidak bisa menurunkan jumlah kolom grid');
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
  // POOL tier (Fase 26): padding kartu tidak disepakati >= 2 brand di
  // terpilih maupun korpus -> gutter dari nilai pool grd-gutter-24
  // (sourced, 3 brand: cal + vercel + hp — ambang >= 2 tetap). Angka
  // di-parse dari pool + diverifikasi di statement; gagal -> THROW.
  let gutterPool = false;
  let gutterPoolValue = null;
  if (!gutterFound) {
    const poolGutter = poolNumericValue(directionAxes, 'grid', 'grd-gutter-24', /(\d+)\s*px/);
    const poolGutterBrands = poolValueBrands(directionAxes, 'grid', 'grd-gutter-24');
    if (poolGutter && poolGutterBrands.length >= 2) {
      gutterFound = { px: poolGutter.px, brands: poolGutterBrands, byBrand: new Map() };
      gutterPool = true;
      gutterPoolValue = poolValueById(directionAxes, 'grid', 'grd-gutter-24');
      poolNotes.push(`grid: POOL direction-axes.json (grd-gutter-24 — gutter ${poolGutter.px}px disepakati ${poolGutterBrands.join(' + ')}) — padding kartu tidak disepakati >= 2 referensi terpilih maupun korpus`);
    }
  }
  if (!gutterFound) {
    throw new Error('reference-deal: padding kartu tidak disepakati >= 2 referensi terpilih, korpus, maupun pool tambang — tidak bisa menurunkan gutter grid');
  }
  const gutterPx = gutterFound.px;
  const gutterBrands = gutterFound.brands;
  const cardPaddingByBrand = gutterFound.byBrand;
  // Prinsip gutter: jalur lama mengutip "komponen: spesifikasi" kartu;
  // jalur pool mengutip statement nilai pool apa adanya (tidak ada
  // komponen kartu di pool — statement-nya sendiri adalah buktinya).
  const gutterPrinciples = gutterPool
    ? poolPrinciples(gutterPoolValue)
    : gutterBrands.map((b) => ({ principle: `${cardPaddingByBrand.get(b).component}: ${cardPaddingByBrand.get(b).spec}`, brand: b, source: brandSource(b) }));
  // Fase 27 Bagian 1 — PILIHAN grid: bundel (lebar, kolom, gutter).
  // Bundel A = hasil LY-G di atas (lebar homepage satu brand + kolom
  // homepage + gutter konsensus >= 2 brand). Bundel B/C = lebar
  // alternatif dari pola max-content korpus yang berpasangan dengan
  // kolom di statement yang SAMA (cursor 1200 + 12-col editorial; bmw
  // 1440 + 12-col) — pairing berprovenance, bukan gabungan bebas.
  // Gutter 24 sama untuk semua bundel (satu-satunya gutter grid sourced).
  // briefFit 0 semua (brief tidak menyebut lebar); pemenang diputus
  // refSupport (homepage terpilih) + corpusSupport + urutan kandidat.
  const gridWidthCounts = new Map();
  for (const rec of brandsData?.brands ?? []) {
    for (const pat of rec?.layoutPatterns ?? []) {
      const m = /max content ~?(\d+)px/i.exec(pat);
      if (m) {
        const w = Number(m[1]);
        if (!gridWidthCounts.has(w)) gridWidthCounts.set(w, new Set());
        gridWidthCounts.get(w).add(rec.brand);
      }
    }
  }
  const gridPairFor = (width) => {
    for (const rec of brandsData?.brands ?? []) {
      for (const pat of rec?.layoutPatterns ?? []) {
        const wm = /max content ~?(\d+)px/i.exec(pat);
        const cm = /(\d+)-column/i.exec(pat);
        if (wm && cm && Number(wm[1]) === width) {
          return { columns: Number(cm[1]), brand: rec.brand, statement: pat, source: rec.source ?? null };
        }
      }
    }
    return null;
  };
  const homepageWidthCarriers = (width) => (selected ?? []).filter((ref) =>
    (layoutPatternsOf(ref.brand) ?? []).some((p) => {
      const m = /max content ~?(\d+)px/i.exec(p);
      return m && Number(m[1]) === width && /homepage/i.test(p);
    })).map((s) => s.brand);
  const gridBundleA = {
    id: `grid-${contentMaxWidthPx}-${columns}-24`,
    width: contentMaxWidthPx, columns, gutterPx,
    carriers: homepageWidthCarriers(contentMaxWidthPx),
    corpusCount: gridWidthCounts.get(contentMaxWidthPx)?.size ?? 0,
    provenance: 'LY-G1/2/3: lebar homepage satu brand + kolom homepage + gutter disepakati >= 2 brand',
  };
  const gridBundleCandidates = [gridBundleA];
  const altWidths = [...gridWidthCounts.entries()]
    .filter(([w]) => w !== contentMaxWidthPx)
    .sort((a, b) => (b[1].size - a[1].size) || (a[0] - b[0]))
    .slice(0, 2);
  for (const [w] of altWidths) {
    const pair = gridPairFor(w);
    if (!pair) continue;
    gridBundleCandidates.push({
      id: `grid-${w}-${pair.columns}-24`,
      width: w, columns: pair.columns, gutterPx,
      carriers: homepageWidthCarriers(w),
      corpusCount: gridWidthCounts.get(w)?.size ?? 0,
      provenance: `pairing ${pair.brand}: "${pair.statement}"`,
      pairBrand: pair.brand, pairStatement: pair.statement, pairSource: pair.source,
    });
  }
  const gridScored = gridBundleCandidates.map((b) => {
    const scores = { briefFit: 0, refSupport: refSupportFor(selected, b.carriers), corpusSupport: corpusBand(b.corpusCount), gateMargin: 0 };
    return { ...b, scores, total: totalOf(scores) };
  });
  const gridChoice = scoreCandidates(gridScored);
  if (!gridChoice.winner) {
    throw new Error('reference-deal: tidak ada kandidat grid yang lolos — tidak bisa menurunkan grid');
  }
  contentMaxWidthPx = gridChoice.winner.width;
  columns = gridChoice.winner.columns;
  const gridEntryPrinciples = gridChoice.winner.id === gridBundleA.id
    ? [contentMaxWidthCite, columnsCite, ...gutterPrinciples]
    : [{ principle: gridChoice.winner.pairStatement, brand: gridChoice.winner.pairBrand, source: gridChoice.winner.pairSource }, ...gutterPrinciples];
  derivation.push({
    axis: 'layout-grid',
    value: `contentMaxWidth ${contentMaxWidthPx}px; columns ${columns}; gutter ${gutterPx}px`,
    rule: 'LY-G1/2/3: lebar konten dari angka homepage satu brand (airbnb); kolom dari angka grid homepage satu brand (airbnb 6-column); gutter dari padding kartu yang disepakati >= 2 brand (bukan satu brand saja)',
    principles: gridEntryPrinciples,
    notes: [
      `kolom ${columns} didukung pola grid multi-kolom referensi lain: ${columnRanges.map((r) => `${r.brand} ${r.lo}–${r.hi}-up`).join('; ') || '(tidak ada pola range)'}`,
      gutterPool
        ? `gutter ${gutterPx}px disepakati ${gutterBrands.join(' + ')} (POOL direction-axes.json: grd-gutter-24)`
        : `gutter ${gutterPx}px disepakati ${gutterBrands.join(' + ')} (padding komponen *card* masing-masing)`,
      ...(gridFallback ? ['LY-FALLBACK lintas-korpus: satu atau lebih sumbu grid tidak punya bukti di referensi terpilih — dicari di seluruh korpus (aturan sama: lebar homepage satu brand, kolom homepage, gutter disepakati >= 2 brand)'] : []),
      ...(widthPool ? [`POOL direction-axes.json: lebar konten ${contentMaxWidthPx}px dari grd-max-1280 (homepage/marketing, LY-G) — referensi terpilih maupun korpus tidak membawa pola homepage`] : []),
      ...(columnsPool ? [`POOL direction-axes.json: kolom ${columns} dari grd-6-col (LY-G) — referensi terpilih maupun korpus tidak membawa pola grid`] : []),
      ...(gutterPool ? ['POOL direction-axes.json: gutter dari grd-gutter-24 — padding kartu tidak disepakati >= 2 referensi terpilih maupun korpus'] : []),
    ],
    candidates: gridScored,
    choice: { winner: gridChoice.winner.id, tieBreak: gridChoice.tieBreak, weights: { ...CHOICE_WEIGHTS } },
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
  let ladder = [...sectionValues.keys()]
    .filter((v) => Number.isInteger(v) && v % 8 === 0 && v >= 120)
    .filter((v) => (sectionValues.get(v) ?? []).length >= 2)
    .sort((a, b) => a - b);
  // POOL tier (Fase 26): tidak ada nilai section-level yang lolos LY-S3
  // di korpus referensi -> tangga dari nilai pool rit-s3-120/128/160
  // (sourced, tiap anak tangga disepakati >= 2 brand — aturan LY-S3
  // yang SAMA, bukan pelonggaran). Tangga parsial / nilai tak lolos
  // aturan -> poolSpacingLadder mengembalikan [] -> THROW di bawah.
  let ladderCites = null;
  let spacingPool = false;
  let poolLadder = null;
  if (ladder.length === 0) {
    poolLadder = poolSpacingLadder(directionAxes);
    if (poolLadder.length > 0) {
      ladder = poolLadder.map((r) => r.px);
      ladderCites = poolLadder.flatMap((r) => r.cites);
      spacingPool = true;
      poolNotes.push(`ritme: POOL direction-axes.json (rit-s3-${ladder.join('/rit-s3-')} — tangga ${ladder.join('/')}px) — tidak ada nilai section-level kelipatan 8 >= 120px yang disepakati >= 2 brand di korpus referensi`);
    }
  }
  if (ladder.length === 0) {
    throw new Error('reference-deal: tidak ada nilai section-level kelipatan 8 >= 120px yang disepakati >= 2 brand di korpus referensi maupun pool tambang — tidak bisa menurunkan ritme spacing (jangan pakai padding komponen tile/kartu)');
  }
  // Fase 28 (Pekerja B) — PILIHAN tangga ritme: LY-S3 penuh vs LY-S3
  // compact. Sensus ulang sectionSpacingByValue (Fase 28, probe): nilai
  // section-level yang lolos aturan LY-S3 (bulat, kelipatan 8, >= 120px,
  // disepakati >= 2 brand) HANYA [120, 128, 160] — 144px hanya v0
  // (1 brand). Jadi TIDAK ADA tangga alternatif dari nilai lain: satu-
  // satunya tangga legal kedua adalah SUBSET tangga yang sama — compact
  // [120, 128]px (tanpa anak puncak 160px). 96px (36 brand, nilai section
  // paling umum) TETAP ilegal: R59 (qa-hallmark.mjs: gap < 120px FAIL,
  // dan tier tunggal = "semua gap sama" FAIL) — lihat candidates di
  // bawah; jangan pakai 96px sebagai alternatif.
  // Aturan pilih (bukan sekadar tangga kedua yang tak pernah menang):
  // sinyal DENSITAS brief — kata sifat di feeling/aestheticRisk/
  // loadBearingIdea (field karakter yang sama dengan briefPhotoCue).
  // 'dense' (padat/rapat/ringkas/efisien/compact/dense/tight) -> compact
  // briefFit 2; 'generous' (lapang/lega/bernapas/longgar/airy/spacious/
  // generous) -> LY-S3 penuh briefFit 2; keduanya/ tidak ada -> 0
  // (standing rule menang). refSupport compact = referensi terpilih yang
  // membawa nilai section 120/128; corpusSupport = brand distinct di
  // anak tangganya. Tanpa sinyal densitas compact TIDAK PERNAH menang
  // (total maks 4 < 6 LY-S3) — itu by design, bukan bug: varian hanya
  // hidup bila brief memintanya.
  const densityCue = (() => {
    const text = [brief?.direction?.feeling, brief?.direction?.aestheticRisk, brief?.direction?.loadBearingIdea]
      .filter(Boolean).join(' ');
    const has = (w) => new RegExp(`\\b${w}\\b`, 'i').test(text);
    const dense = ['padat', 'rapat', 'ringkas', 'efisien', 'compact', 'dense', 'tight'].some(has);
    const generous = ['lapang', 'lega', 'bernapas', 'bernafas', 'longgar', 'airy', 'spacious', 'generous'].some(has);
    if (dense && generous) return 0;
    if (dense) return 'dense';
    if (generous) return 'generous';
    return 0;
  })();
  // Brand per anak tangga (sumber sama dengan ladderCites: korpus bila
  // tangga dari korpus, pool bila tangga dari pool) — untuk corpusCount
  // + carriers tiap kandidat tangga.
  const rungBrands = new Map();
  if (spacingPool && poolLadder) {
    for (const r of poolLadder) rungBrands.set(r.px, new Set(r.cites.map((c) => c.brand)));
  } else {
    for (const v of ladder) rungBrands.set(v, new Set((sectionValues.get(v) ?? []).map((c) => c.brand)));
  }
  const brandsOfLadder = (arr) => new Set(arr.flatMap((v) => [...(rungBrands.get(v) ?? [])]));
  const selectedBrandSet = new Set((selected ?? []).map((s) => s.brand));
  const carriersOfLadder = (arr) => [...brandsOfLadder(arr)].filter((b) => selectedBrandSet.has(b));
  // Tangga compact = LY-S3 tanpa anak puncak (butuh >= 3 anak agar sisa
  // >= 2 nilai — satu nilai = tier tunggal = gagal R59 "semua gap sama").
  const compactLadder = ladder.length >= 3 ? ladder.slice(0, -1) : null;
  if (!ladderCites) {
    ladderCites = ladder.flatMap((v) => (sectionValues.get(v) ?? []).map((c) => ({ principle: c.statement, brand: c.brand, source: c.source })));
  }
  // Fase 27 Bagian 1 — PILIHAN ritme: tangga LY-S3 vs tier tunggal
  // 96/80. Gate keras R59 (qa-hallmark: "Section gaps: >=120px and
  // varied"): tier 96 dan 80 DIEKSKLUSI (gap < 120px; tier tunggal
  // juga tidak bervariasi) — bukan di-skor. Fase 28: LY-S3 compact
  // [120/128]px adalah kandidat LEGAL kedua (tiap anak >= 120px,
  // bervariasi, berprovenance rit-s3-120/128) — ia menang hanya bila
  // brief memberi sinyal 'dense' (briefFit 2 -> total 8 vs 6 LY-S3).
  const ladderCorpus = new Set(ladderCites.map((c) => c.brand)).size;
  // refSupport 2 untuk LY-S3 adalah STANDING RULE (tiap anak tangga
  // disepakati >= 2 brand di tingkat section) — bukan refSupport dari
  // satu brand terpilih; dicatat eksplisit di sini dan di docs.
  const lyScores = { briefFit: densityCue === 'generous' ? 2 : 0, refSupport: 2, corpusSupport: corpusBand(ladderCorpus), gateMargin: 0 };
  const rhythmCandidates = [
    {
      id: 'ritme-ly-s3',
      value: `tangga ${ladder.join('/')}px`,
      provenance: 'LY-S3: nilai level-section korpus, kelipatan 8, >= 120px, disepakati >= 2 brand per anak tangga',
      carriers: [],
      corpusCount: ladderCorpus,
      briefFit: lyScores.briefFit,
      scores: lyScores,
      total: totalOf(lyScores),
    },
    ...(compactLadder ? (() => {
      const compactCorpus = brandsOfLadder(compactLadder).size;
      const compactCarriers = carriersOfLadder(compactLadder);
      const compactScores = {
        briefFit: densityCue === 'dense' ? 2 : 0,
        refSupport: refSupportFor(selected, compactCarriers),
        corpusSupport: corpusBand(compactCorpus),
        gateMargin: 0,
      };
      return [{
        id: 'ritme-ly-s3-compact',
        value: `tangga ${compactLadder.join('/')}px (compact — tanpa puncak ${ladder[ladder.length - 1]}px)`,
        provenance: `LY-S3 compact: subset tangga LY-S3 (rit-s3-${compactLadder.join('/rit-s3-')} — tiap anak tangga disepakati >= 2 brand di tingkat section, sama seperti LY-S3 penuh)`,
        carriers: compactCarriers,
        corpusCount: compactCorpus,
        briefFit: compactScores.briefFit,
        scores: compactScores,
        total: totalOf(compactScores),
      }];
    })() : []),
    {
      id: 'ritme-96',
      value: 'tier tunggal 96px',
      provenance: 'rit-section-96: nilai section paling umum di korpus',
      carriers: [],
      corpusCount: (sectionValues.get(96) ?? []).length,
      briefFit: 0,
      scores: null, total: null,
      excluded: 'R59 (qa-hallmark): gap section 96px < 120px (dan tier tunggal tidak bervariasi) — kandidat DIKELUARKAN',
    },
    {
      id: 'ritme-80',
      value: 'tier tunggal 80px',
      provenance: 'rit-section-80: tier section 80px dari 15 brand',
      carriers: [],
      corpusCount: (sectionValues.get(80) ?? []).length,
      briefFit: 0,
      scores: null, total: null,
      excluded: 'R59 (qa-hallmark): gap section 80px < 120px (dan tier tunggal tidak bervariasi) — kandidat DIKELUARKAN',
    },
  ];
  const rhythmChoice = scoreCandidates(rhythmCandidates);
  if (!rhythmChoice.winner) {
    throw new Error('reference-deal: tidak ada kandidat ritme yang lolos — tidak bisa menurunkan ritme spacing');
  }
  const winnerLadder = rhythmChoice.winner.id === 'ritme-ly-s3-compact' ? compactLadder : ladder;
  const sectionPaddingPx = winnerLadder[winnerLadder.length - 1];
  const nonFooterSections = sections.filter((s) => s.kind !== 'footer');
  const sectionGapsPx = nonFooterSections.map((_, i) => winnerLadder[i % winnerLadder.length]);
  const spacingScalePx = [...new Set([8, 16, gutterPx, 48, ...winnerLadder])].sort((a, b) => a - b);
  derivation.push({
    axis: 'layout-spacing',
    value: `sectionGaps ${sectionGapsPx.join('/')}px (siklus tangga ${winnerLadder.join('/')}px); peak ${sectionPaddingPx}px; scale ${spacingScalePx.join(' / ')}px (basis 8pt)`,
    rule: 'LY-S3: tangga section dari nilai LEVEL-SECTION korpus (spacingRhythm 134 record DESIGN.md) — bilangan bulat, kelipatan 8, >= 120px (lantai R59, tetap), disepakati >= 2 brand; penugasan ke section = siklus tangga menurut urutan section (sintesis ADES); puncak tangga = sectionPaddingPx',
    principles: ladderCites,
    notes: [
      spacingPool
        ? poolLadder.map((r) => `${r.px}px disepakati ${[...new Set(r.cites.map((c) => c.brand))].join(' + ')} (POOL direction-axes.json: rit-s3-${r.px})`).join('; ')
        : `120px disepakati ${(sectionValues.get(120) ?? []).map((c) => c.brand).join(' + ')}; 128px disepakati ${(sectionValues.get(128) ?? []).map((c) => c.brand).join(' + ')} (+ todoist, verifikasi manual — "space between feature rows ... jumps to 128px+"); 160px disepakati ${(sectionValues.get(160) ?? []).map((c) => c.brand).join(' + ')}`,
      spacingPool
        ? 'POOL direction-axes.json: tangga LY-S3 dari nilai pool rit-s3-120/128/160 (sourced, tiap anak tangga disepakati >= 2 brand) — korpus referensi (brandsData) tidak membawa nilai section-level yang lolos aturan LY-S3'
        : 'BUKTI TERPILIH TIDAK CUKUP: section airbnb 64px ("Section padding (vertical): {spacing.section} (64px) for major page bands"), apple 80px DI DALAM tile ("Section vertical padding: {spacing.section} (80px) inside a product tile"), starbucks tanpa nilai section (maks 64px) — semua < 120px, jadi tangga diturunkan lintas-korpus, bukan dari 3 brand terpilih',
      `tangga ${spacingScalePx.join('/')}px: 8 dan 16 dan 48 adalah kelipatan basis 8pt (sintesis ADES — pola yang sama dengan clamp tipografi); ${gutterPx}px gutter + anak tangga ${winnerLadder.join('/')}px adalah angka bereviden`,
      `Tegangan jujur: 96px adalah nilai section paling umum di korpus (${(sectionValues.get(96) ?? []).length} brand) tapi gagal lantai R59 — lantai adalah gate, bukan selera; bila lantai berubah, 96px kembali masuk arena dan belum tentu LY-S3 menang`,
      spacingPool
        ? 'Dikecualikan oleh aturan: rit-s3-144 (pool, 1 brand v0 — status fallback-corpus, bukan sourced, jadi bukan anggota tangga)'
        : 'Dikecualikan oleh aturan: 144px v0 (1 brand); 150px arc (1 brand, bukan kelipatan 8); 168.75px langchain + 182.86px basecamp (bukan kelipatan 8); 192px vercel + 200px gitbook (1 brand, khusus hero/CTA); 208px lovable (1 brand, rentang)',
      ...(densityCue === 'dense' && compactLadder
        ? [`Fase 28: brief memberi sinyal densitas ("padat"/"ringkas"/"efisien" di feeling) — tangga compact [${compactLadder.join('/')}]px (tanpa puncak 160px) menang atas LY-S3 penuh (briefFit 2)`]
        : densityCue === 'generous'
          ? ['Fase 28: brief memberi sinyal kelapangan ("lapang"/"lega" di feeling) — LY-S3 penuh menang dengan briefFit 2 atas compact']
          : []),
    ],
    candidates: rhythmCandidates,
    choice: { winner: rhythmChoice.winner.id, tieBreak: rhythmChoice.tieBreak, weights: { ...CHOICE_WEIGHTS } },
  });

  // Entri fallback lintas-korpus yang berdiri sendiri (paralel dengan
  // deriveDeal): board/gate melihat satu tempat, bukan membaca notes
  // tiap sumbu. Spacing LY-S3 selalu lintas-korpus (dicatat di
  // layout-spacing), jadi bukan fallback — hanya ritme band + grid.
  if (rhythmFallback || gridFallback || poolNotes.length > 0) {
    const poolAxes = [...new Set(poolNotes.map((n) => n.split(':')[0]))].join(' + ');
    const fromCorpus = [rhythmFallback && 'ritme', gridFallback && 'grid'].filter(Boolean);
    const valueParts = [];
    if (fromCorpus.length > 0) valueParts.push(`${fromCorpus.join(' + ')} dari korpus`);
    if (poolNotes.length > 0) valueParts.push(`${poolAxes} dari pool`);
    derivation.push({
      axis: 'ly-fallback',
      value: valueParts.join(' + '),
      rule: 'LY-FALLBACK: tiap sumbu dicari di referensi terpilih dulu; bila kosong, di seluruh korpus dengan aturan + ambang yang sama; fallback dicatat, bukan disembunyikan; korpus kosong tetap THROW'
        + (poolNotes.length > 0 ? ' POOL (Fase 26): bila korpus pun kosong/tidak tersedia, sumbu dicari di pool tambang data/direction-axes.json (nilai berprovenance, status sourced, ambang sama) — pemakaian pool dicatat di notes berawalan POOL; pool kosong tetap THROW.' : ''),
      principles: [],
      notes: [
        ...(rhythmFallback ? ['ritme: LY-FALLBACK lintas-korpus (referensi terpilih tidak membawa prinsip/pattern ritme band selang-seling)'] : []),
        ...(gridFallback ? ['grid: LY-FALLBACK lintas-korpus (satu atau lebih sumbu grid tidak punya bukti di referensi terpilih)'] : []),
        ...poolNotes,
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

/**
 * Fase 28 — CERMIN dukungan compiler (bukan sumber kedua). Modul ini
 * murni (tidak mengimpor compiler — compile.mjs menarik compile-legacy
 * yang besar); guard pasca-pilihan hero/momen memeriksa pemenang
 * terhadap cermin ini, dan test/hero-moment-forms.test.mjs menegaskan
 * cermin ini SAMA dengan HERO_FRAMINGS / MOMENT_GALLERY_FORMS di
 * src/compiler/compile.mjs. Bila compiler menambah bentuk, tambah di
 * sini + di test — cermin yang meleset membuat test gagal, bukan
 * derivasi diam-diam memakai bentuk yang tidak dirender.
 */
export const COMPILER_HERO_FRAMINGS = ['demo-led', 'full-bleed-photo', 'immersive-image', 'editorial-asymmetric', 'evidence-strip', 'text-led', 'interaction-led', 'monument-wordmark'];
export const COMPILER_MOMENT_GALLERY_FORMS = { 'lightbox-gallery': 'lightbox-grid', 'horizontal-gallery': 'horizontal-scroll', 'feature-gallery': 'feature-grid' };

export function deriveDeal({ selected, principles, brief, brandsData, benchmarks = [], catalogPalettes = [], referenceIndex, directionAxes = null }) {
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
  // POOL (Fase 26): tier ketiga — bila terpilih + korpus sama-sama kosong,
  // sumbu dicari di pool tambang data/direction-axes.json (lihat helper
  // pool* di atas + docs/qa/direction-wiring.md). Tanpa pool, perilaku
  // lama dipertahankan persis; pool kosong tetap THROW.
  const fallbackNotes = [];
  const poolNotes = [];
  // Fase 27 Bagian 1: preferensi warna brief sebagai input skor (bukan
  // gate ya/tidak) — di-parse sekali di sini, dipakai kandidat aksen +
  // kanvas. Lihat parseBriefColors + docs/qa/direction-choice.md.
  const briefColors = parseBriefColors(brief);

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
  // POOL tier (Fase 26): terpilih + korpus sama-sama kosong -> kanvas dari
  // nilai pool kom-alternating-bands (ritme selang-seling, LY-C1) +
  // kom-color-block-rhythm (kehangatan: "cream hero"). Statement pool
  // adalah teks layoutPatterns, bukan prinsip index.json — regex pool
  // ditulis untuk teks itu (/alternat/i, /cream hero|warm/i), bukan
  // regex prinsip di atas; pemakaian pool dicatat di notes + poolNotes.
  let canvasPool = false;
  if (alternating.length === 0 && warmCanvas.length === 0 && lightDominant.length === 0) {
    const poolAlt = poolMatches(directionAxes, 'komposisi', 'kom-alternating-bands', /alternat/i);
    const poolWarm = poolMatches(directionAxes, 'komposisi', 'kom-color-block-rhythm', /cream hero|warm/i);
    if (poolAlt.length > 0 || poolWarm.length > 0) {
      alternating = poolAlt;
      warmCanvas = poolWarm;
      canvasPool = true;
      poolNotes.push('canvas: POOL direction-axes.json (kom-alternating-bands + kom-color-block-rhythm) — referensi terpilih maupun korpus tidak membawa prinsip canvas');
    }
  }
  if (alternating.length === 0 && warmCanvas.length === 0 && lightDominant.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip canvas (terang/selang-seling) dari referensi terpilih, korpus, maupun pool tambang — tidak bisa menurunkan kanvas');
  }
  if (canvasFallback) fallbackNotes.push('canvas: LY-FALLBACK lintas-korpus (referensi terpilih tidak membawa prinsip canvas)');
  const colorNotes = String(brief?.direction?.colorNotes ?? '');
  const warmAsked = /hangat/i.test(colorNotes);
  if (!warmAsked && warmCanvas.length === 0) {
    throw new Error('reference-deal: kehangatan palet tidak didukung brief (colorNotes) maupun prinsip (warm cream) — tidak bisa menurunkan palet hangat');
  }
  // Fase 27 Bagian 1 — PILIHAN kanvas (bukan lagi satu nilai clamp yang
  // tak terlihat): warm-cream (dieksklusi gate binary), warm-off-white
  // (pemenang lama), pure-white. Pemenang HARUS warm-off-white: mekanisme
  // clamp PL-G1 di bawah hanya menghasilkan #E9E9E7 — bila skor memilih
  // yang lain, derivasi gagal fail-closed (bukan diam-diam memakai hex
  // lain dari yang dipilih). Dengan bobot saat ini pure-white tidak
  // pernah menang (briefFit 0 vs off-white >= 0 + urutan kandidat),
  // jadi guard ini belum pernah memicu — ia menjaga kejujuran, bukan
  // menutup jalan (bila pure-white harus bisa menang, PL-G1 yang harus
  // direvisi dulu, bukan guard ini yang dihapus diam-diam).
  // Fase 28 (Pekerja B) — KOREKSI probe Fase 22/23: kanvas TIDAK hanya
  // menyisakan #E9E9E7. Probe ulang (docs/qa/derivation-variation.md)
  // menguji grid off-white terhadap SEMUA gate (tint R-B <= 4, jarak
  // canvas benchmark >= 20, kontras ground/muted >= 4,5): SELURUH
  // keluarga #DFDFDF–#EBEBEB (netral, tint 0) + varian tint 2/4 yang
  // lebih gelap (#E1DFDF, #E3E1E1, #E5E3E3, #E7E5E5, #EDE9E9) LOLOS.
  // Probe lama hanya menguji hex di dekat krem (#F2E9D9, #F0EEE9,
  // #EFEEEB — semuanya terlalu terang/dekat benchmark) sehingga
  // menyimpulkan "hanya #E9E9E7" — kesimpulan itu SALAH, bukan
  // constraint keras. Yang benar-benar keras: (a) tint > 4 FAIL binary,
  // (b) kanvas terang > #EBEBEB FAIL jarak benchmark (terlalu dekat
  // #F5F5F5 v16 / #F7F3EC roda-pagi), (c) kanvas < #DFDFDF FAIL kontras
  // muted/canvas (< 4,5). Di dalam pita lolos itu dipilih SATU
  // pendaratan netral: #E9E9E9 — lightness SAMA dengan #E9E9E7 (R=G=
  // 0xE9), hanya tint hangatnya dihapus (R-B 2 -> 0). Pendaratan ini
  // BUKAN hex brand mana pun (tidak ada role canvas korpus #E9E9E9) —
  // sama seperti #E9E9E7, ia sintesis pergeseran PL-G1, bukan salinan.
  // Aturan pilih: briefFit 2 bila brief menyukai netral/sejuk (kata
  // dingin/sejuk/netral/abu/monokrom/cool/neutral/gray di sisi SUKA
  // colorNotes + feeling — cermin briefLikesWarm, sisi yang berlawanan,
  // tanpa aestheticRisk: kata suhu di sana mendeskripsikan klise yang
  // dihindari, bukan preferensi); 0 bila brief menyukai hangat atau diam
  // soal suhu (default tetap jejak hangat — bukan netral). Bukti korpus: 17 brand
  // dengan role canvas terang-netral (semua channel >= 0xF0, tint -4..4,
  // bukan #FFFFFF, bukan kertas benchmark) — dihitung dari brandsData,
  // bukan dihafal. refSupport = carriers "kanvas terang" yang sama
  // dengan off-white; gateMargin dari kontras + jarak benchmark.
  // Suhu kanvas (Fase 28): kata dingin/sejuk/netral/abu/monokrom di sisi
  // SUKA colorNotes + feeling. aestheticRisk SENGAJA tidak dibaca:
  // kata suhu di sana mendeskripsikan KLISE yang dihindari ("klise
  // biru-korporat yang dingin"), bukan preferensi — membacanya memberi
  // false positive (brief pembayaran yang menyebut "dingin" sebagai klise
  // akan salah dikira menyukai sejuk). parseBriefColors membaca
  // aestheticRisk untuk HUE (oxblood Kalimas memang preferensi di
  // mitigasinya); untuk SUHU, feeling + colorNotes-liked sudah cukup
  // dan tidak punya false positive itu.
  const coolLiked = (() => {
    const parts = String(brief?.direction?.colorNotes ?? '').split(/hindari|hindar|jangan/i);
    const likedText = [parts[0] ?? '', String(brief?.direction?.feeling ?? '')].join(' ');
    return /\b(dingin|sejuk|netral|abu|monokrom|monochrome|cool|neutral|gray|grey)\b/i.test(likedText);
  })();
  const canvasCandidates = buildCanvasCandidates({ selected, principles, corpusPrinciples, brandsData, benchmarks, briefColors });
  {
    const NEUTRAL_CANVAS_HEX = '#E9E9E9';
    const lightCarriers = canvasCandidates[0]?.carriers ?? [];
    const benchmarkPaperHexes = new Set((benchmarks ?? []).flatMap((bm) => (bm.tokens ?? [])
      .filter((t) => /paper|canvas|bg/i.test(t.name))
      .map((t) => String(t.hex ?? '').toUpperCase())));
    const neutralCanvasBrands = new Set();
    for (const rec of brandsData?.brands ?? []) {
      for (const r of rec?.palette?.roles ?? []) {
        if (String(r.name ?? '').toLowerCase() !== 'canvas' || !r.hex) continue;
        const hex = String(r.hex).toUpperCase();
        const [nr, ng, nb] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
        const tint = nr - nb;
        if (Math.min(nr, ng, nb) >= 0xF0 && tint >= -4 && tint <= 4 && hex !== '#FFFFFF' && !benchmarkPaperHexes.has(hex)) {
          neutralCanvasBrands.add(rec.brand);
        }
      }
    }
    const groundHex = hslToHex(...PALETTE_SYNTHESIS.ground.hsl);
    const mutedHex = hslToHex(...PALETTE_SYNTHESIS.muted.hsl);
    const neutralTint = parseInt(NEUTRAL_CANVAS_HEX.slice(1, 3), 16) - parseInt(NEUTRAL_CANVAS_HEX.slice(5, 7), 16);
    const neutralPaperDeltas = (benchmarks ?? []).map((bm) => {
      const paper = (bm.tokens ?? []).find((t) => /paper|canvas|bg/i.test(t.name));
      return paper ? { benchmark: bm.name, paperHex: paper.hex, delta: hexDelta(NEUTRAL_CANVAS_HEX, paper.hex) } : null;
    }).filter(Boolean);
    const neutralMinPaperDelta = neutralPaperDeltas.length > 0 ? Math.min(...neutralPaperDeltas.map((x) => x.delta)) : null;
    const neutralContrastGround = contrastRatio(groundHex, NEUTRAL_CANVAS_HEX) ?? 0;
    const neutralContrastMuted = contrastRatio(mutedHex, NEUTRAL_CANVAS_HEX) ?? 0;
    const neutralMinContrast = Math.min(neutralContrastGround, neutralContrastMuted);
    const neutralBase = {
      id: 'canvas-neutral-off-white', hex: NEUTRAL_CANVAS_HEX,
      provenance: 'kanvas netral #E9E9E9 — pendaratan netral pergeseran PL-G1 yang sama dengan #E9E9E7 (lightness sama, tint hangat R-B 2 -> 0); lolos binary (tint 0 <= 4), jarak benchmark, kontras (probed Fase 28)',
      briefFit: coolLiked ? 2 : 0, corpusCount: neutralCanvasBrands.size,
      tint: neutralTint, carriers: lightCarriers,
      minBenchmarkDelta: neutralMinPaperDelta, paperDeltas: neutralPaperDeltas,
      contrastGround: neutralContrastGround, contrastMuted: neutralContrastMuted,
    };
    let neutralCandidate;
    if (neutralTint > 4) {
      neutralCandidate = { ...neutralBase, scores: null, total: null, excluded: `binary cream-palette: tint hangat R-B=${neutralTint} > 4 — kandidat DIKELUARKAN` };
    } else if (neutralMinPaperDelta !== null && neutralMinPaperDelta < BENCHMARK_DISTANCE.canvasMinDelta) {
      neutralCandidate = { ...neutralBase, scores: null, total: null, excluded: `jarak canvas benchmark ${neutralMinPaperDelta} < ${BENCHMARK_DISTANCE.canvasMinDelta} — kandidat DIKELUARKAN` };
    } else if (neutralMinContrast < 4.5) {
      neutralCandidate = { ...neutralBase, scores: null, total: null, excluded: `kontras kanvas ${neutralMinContrast.toFixed(2)} < 4,5 (ground ${neutralContrastGround.toFixed(2)} / muted ${neutralContrastMuted.toFixed(2)}) — kandidat DIKELUARKAN` };
    } else {
      const neutralScores = {
        briefFit: neutralBase.briefFit,
        refSupport: refSupportFor(selected, lightCarriers),
        corpusSupport: corpusBand(neutralBase.corpusCount),
        gateMargin: neutralMinPaperDelta === null ? contrastBand(neutralMinContrast) : Math.min(contrastBand(neutralMinContrast), deltaBand(neutralMinPaperDelta)),
      };
      neutralCandidate = { ...neutralBase, scores: neutralScores, total: totalOf(neutralScores) };
    }
    // Urutan kandidat: warm-cream (dieksklusi), warm-off-white, NEUTRAL,
    // pure-white — netral sesudah hangat agar seri (brief diam soal suhu)
    // tetap dimenangkan jejak hangat (candidate-order).
    canvasCandidates.splice(2, 0, neutralCandidate);
  }
  const canvasChoice = scoreCandidates(canvasCandidates);
  if (!canvasChoice.winner) {
    throw new Error('reference-deal: tidak ada kandidat kanvas yang lolos gate keras (tint binary / jarak benchmark / kontras) — tidak bisa menurunkan kanvas');
  }
  // Fase 28: guard diperluas ke pendaratan netral — PL-G1 di bawah kini
  // menghasilkan #E9E9E7 ATAU #E9E9E9 mengikuti pemenang. Pure-white
  // tetap belum didukung clamp (bukan pemenang yang sah) — guard ini
  // tetap fail-closed untuknya.
  if (canvasChoice.winner.id !== 'canvas-warm-off-white' && canvasChoice.winner.id !== 'canvas-neutral-off-white') {
    throw new Error(`reference-deal: pemenang kanvas ${canvasChoice.winner.id} belum didukung mekanisme clamp PL-G1 (yang hanya menghasilkan #E9E9E7/#E9E9E9) — revisi PL-G1 dulu sebelum kandidat ini bisa menang`);
  }
  derivation.push({
    axis: 'canvas',
    value: 'light-warm-alternating',
    rule: 'CD-1/2/3: kanvas terang hangat sebagai lantai default + band gelap selang-seling sebagai divider (bukan border/shadow)',
    principles: cite([...alternating, ...warmCanvas, ...lightDominant]),
    notes: (coolLiked
      ? `brief colorNotes menyukai netral/sejuk dan menghindari hangat (${colorNotes.slice(0, 80)})`
      : warmAsked ? `brief colorNotes meminta "hangat" (${colorNotes.slice(0, 80)})` : 'kehangatan dari prinsip warm cream (brief tidak menyebut hangat)')
      + (canvasPool ? ' — POOL direction-axes.json: bukti kanvas dari kom-alternating-bands + kom-color-block-rhythm (referensi terpilih maupun korpus kosong)' : ''),
    candidates: canvasCandidates,
    choice: { winner: canvasChoice.winner.id, tieBreak: canvasChoice.tieBreak, weights: { ...CHOICE_WEIGHTS } },
  });

  // ---- Palet: satu aksen, hue dari keluarga aksen referensi --------------
  const accentFound = searchPrinciples(principles, corpusPrinciples, /one accent/i, 2);
  let oneAccent = accentFound.matches;
  if (accentFound.fallback) fallbackNotes.push('one-accent: LY-FALLBACK lintas-korpus (referensi terpilih tidak membawa prinsip one-accent)');
  // POOL tier (Fase 26): prinsip one-accent hidup di pool pada sumbu
  // DENSITAS (den-one-accent-scarce — accent-discipline, sourced,
  // apple + binance) — dipakai di sini untuk sumbu PALET karena isinya
  // prinsip one-accent yang sama (apple: "One accent, non-negotiable…").
  // Pemakaian lintas-sumbu ini dicatat eksplisit, bukan disembunyikan;
  // ambang >= 2 brand tetap. Hue aksen TIDAK punya nilai pool (pool
  // tidak membawa hue) — hue tetap dari brandsData, atau THROW.
  let oneAccentPool = false;
  if (oneAccent.length < 2) {
    const poolAccent = poolMatches(directionAxes, 'densitas', 'den-one-accent-scarce', /one accent/i);
    if (poolAccent.length >= 2) {
      oneAccent = poolAccent;
      oneAccentPool = true;
      poolNotes.push(`one-accent: POOL direction-axes.json (den-one-accent-scarce — ${poolAccent.flatMap((m) => m.sources.map((s) => s.brand)).join(' + ')}) — referensi terpilih maupun korpus tidak membawa prinsip one-accent >= 2`);
    }
  }
  if (oneAccent.length < 2) {
    throw new Error(`reference-deal: prinsip "one accent" hanya didukung ${oneAccent.length} referensi (butuh >= 2) — tidak bisa menurunkan palet satu-aksen`);
  }
  // Keluarga hue aksen: HANYA dari role KROMATIK. Role 'primary'
  // putih/hitam (framer #ffffff, webflow #080808, arc #0b0b0b) tidak
  // membawa hue — hexHue() mengembalikan 0 untuk akromatik menurut
  // konvensi, bukan bukti; mengklaim "hue 0 dari #ffffff" adalah
  // provenance palsu.
  // Fase 27 Bagian 1 — PILIHAN aksen (bukan lagi hue pertama yang
  // terpilih): satu kandidat per keluarga hue (maks 3 — terpilih dulu,
  // lalu korpus), disintesis PL-CAL, diuji gate keras, di-skor
  // (briefFit x3). Aturan lama yang dipertahankan: hex TIDAK disalin —
  // hanya hue-nya yang dipakai, lalu dikalibrasi (S55/L38, digelapkan
  // bila kontras < 4,5) per starbucks tier rule ("calibrated to surface
  // role").
  const accentCandidates = buildAccentCandidates({
    selected, brandsData, benchmarks, briefColors,
  });
  if (accentCandidates.length === 0) {
    throw new Error('reference-deal: tidak ada role palet kromatik (primary/accent) di referensi terpilih maupun korpus — tidak bisa menurunkan hue aksen');
  }
  const accentChoice = scoreCandidates(accentCandidates);
  if (!accentChoice.winner) {
    throw new Error(`reference-deal: semua kandidat aksen gagal gate keras (${accentCandidates.map((c) => `${c.id}: ${c.excluded}`).join(' | ')}) — tidak bisa menurunkan hue aksen`);
  }
  const accentWinner = accentChoice.winner;
  const accentHue = accentWinner.hue;
  const accentHueSource = {
    brand: accentWinner.sourceBrand,
    source: (brandsData?.brands ?? []).find((b) => b.brand === accentWinner.sourceBrand)?.source ?? `design-md/${accentWinner.sourceBrand}/DESIGN.md`,
    hex: accentWinner.sourceHex, hue: accentWinner.hue, via: accentWinner.via,
  };
  if (accentWinner.tier === 'corpus') {
    fallbackNotes.push(`hue aksen: LY-FALLBACK lintas-korpus (pemenang hue ${accentHue} dari ${accentHueSource.brand} ${accentHueSource.via} ${accentHueSource.hex} — keluarga ini tidak dibawa role kromatik referensi terpilih; lihat candidates di palette)`);
  }
  const signalHex = accentWinner.hex;
  // roleText primary: Kalimas (airbnb hue 349, L38, tanpa penggelapan)
  // memakai kalimat lama VERBATIM agar token beku byte-identik; pemenang
  // lain memakai template dinamis — jangan klaim airbnb bila hue-nya
  // dari brand lain (provenance palsu).
  const primaryRoleText = (accentWinner.sourceBrand === 'airbnb' && accentHue === 349 && !accentWinner.darkened)
    ? PALETTE_SYNTHESIS.primary.roleText
    : `Satu aksen ${accentWinner.family} (hue ${accentHue}) — hue dari ${accentHueSource.brand} ${accentHueSource.via} ${accentHueSource.hex} (dihitung, bukan disalin), disintesis S55/L${accentWinner.lightness}${accentWinner.darkened ? ' — digelapkan dari L38 agar kontras putih-di-atas >= 4,5' : ''} per starbucks tier rule; putih di atasnya ${accentWinner.contrast.toFixed(2).replace('.', ',')}:1.`;
  const tokens = [
    { name: 'ground', hex: hslToHex(...PALETTE_SYNTHESIS.ground.hsl), role: PALETTE_SYNTHESIS.ground.role, roleText: PALETTE_SYNTHESIS.ground.roleText },
    { name: 'band', hex: hslToHex(...PALETTE_SYNTHESIS.band.hsl), role: PALETTE_SYNTHESIS.band.role, roleText: PALETTE_SYNTHESIS.band.roleText },
    { name: 'canvas', hex: hslToHex(...PALETTE_SYNTHESIS.canvas.hsl), role: PALETTE_SYNTHESIS.canvas.role, roleText: PALETTE_SYNTHESIS.canvas.roleText },
    { name: 'primary', hex: signalHex, role: 'signal', roleText: primaryRoleText },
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
  // KOREKSI Fase 28 (Pekerja B): kalimat "canvas paling terang yang lolos
  // KEDUA batas" di atas TIDAK TEPAT — probe Fase 22/23 hanya menguji hex
  // di dekat krem dan tidak pernah menguji off-white yang LEBIH GELAP.
  // Probe ulang Fase 28 (grid #DFDFDF–#EBEBEB + varian tint 2/4):
  // #EBEBEB (lebih terang dari #E9E9E7) JUGA lolos (delta 21, kontras
  // muted 5,04), begitu pula #E1E1E1–#E7E7E7 dan #E1DFDF–#EDE9E9. Jadi
  // yang keras adalah PITANYA (tint <= 4, delta >= 20, kontras >= 4,5),
  // bukan satu hex — #E9E9E7 adalah pendaratan JEJAK-HANGAT di pita itu,
  // #E9E9E9 pendaratan NETRALnya (lihat kandidat kanvas di atas). Mekanisme
  // clamp di bawah kini mengikuti pemenang (warm -> #E9E9E7, netral ->
  // #E9E9E9); Kalimas (pemenang warm) memakai jalur lama persis.
  const BINARY_CLEAN_PAPER = '#E9E9E7';
  const canvasTargetHex = canvasChoice.winner.id === 'canvas-neutral-off-white' ? '#E9E9E9' : BINARY_CLEAN_PAPER;
  const canvasTargetTint = parseInt(canvasTargetHex.slice(1, 3), 16) - parseInt(canvasTargetHex.slice(5, 7), 16);
  const canvasTok0 = tokens.find((t) => t.name === 'canvas');
  const canvasTint = parseInt(canvasTok0.hex.slice(1, 3), 16) - parseInt(canvasTok0.hex.slice(5, 7), 16);
  const canvasClamped = canvasTint > 4;
  if (canvasClamped) {
    canvasTok0.hex = canvasTargetHex;
    canvasTok0.roleText = canvasChoice.winner.id === 'canvas-neutral-off-white'
      ? 'Neutral off-white page floor (starbucks warm cream, digeser ke #E9E9E9 oleh batas binary cream-palette + jarak benchmark: tint R-B=0, delta >=20 dari semua canvas benchmark, probed Fase 28 — tanpa jejak hangat, sesuai brief yang menyukai netral/sejuk); kontras ground/canvas naik, tetap >= 4,5.'
      : 'Warm off-white page floor (starbucks warm cream, digeser ke #E9E9E7 oleh batas binary cream-palette + jarak benchmark: tint R-B<=4, delta >=20 dari semua canvas benchmark, probed 13 Des 2026 — kehangatan tinggal jejak); kontras ground/canvas naik, tetap >= 4,5.';
  }
  derivation.push({
    axis: 'palette',
    value: tokens.map((t) => `${t.name}=${t.hex}`).join(', '),
    rule: 'PL-1/2/3: SATU aksen (prinsip one-accent, >= 2 brand); hue aksen dari keluarga hue primary referensi (dihitung, bukan disalin); ground/band/muted dari tabel HSL tercatat (hangat, bukan hitam murni)',
    principles: cite(oneAccent),
    notes: [`hue aksen ${accentHue} dari ${accentHueSource.brand} ${accentHueSource.via} ${accentHueSource.hex} (${accentHueSource.source}); disintesis ke ${signalHex} (S55/L${accentWinner.lightness}${accentWinner.darkened ? ', digelapkan dari L38 agar kontras putih-di-atas >= 4,5' : ''}, kalibrasi starbucks tier rule)`, ...(oneAccentPool ? ['POOL direction-axes.json: prinsip one-accent dari den-one-accent-scarce (sumbu densitas — accent-discipline; referensi terpilih maupun korpus tidak membawa one-accent >= 2)'] : [])],
    candidates: accentCandidates,
    choice: { winner: accentWinner.id, tieBreak: accentChoice.tieBreak, weights: { ...CHOICE_WEIGHTS } },
  });
  if (canvasClamped) {
    derivation.push({
      axis: 'palette-gate',
      value: `canvas ${hslToHex(...PALETTE_SYNTHESIS.canvas.hsl)} (tint R-B=${canvasTint}) -> ${canvasTargetHex} (tint R-B=${canvasTargetTint})`,
      rule: canvasChoice.winner.id === 'canvas-neutral-off-white'
        ? 'PL-G1-neutral: pendaratan netral pergeseran PL-G1 (probed Fase 28: #E9E9E9 PASS binary + delta 27 dari roda-pagi; tint R-B=0, tanpa jejak hangat) — tint hangat (R-B) <= 4 DAN delta >= 20 dari semua canvas benchmark'
        : 'PL-G1: canvas paling terang yang lolos impeccable-binary cream-palette (probed 13 Des 2026: #F2E9D9 FAIL, #F0EEE9 FAIL, #EFEEEB PASS tapi delta 14 dari roda-pagi < 20, #E9E9E7 PASS + delta 24/29/36/31) — tint hangat (R-B) <= 4 DAN delta >= 20 dari semua canvas benchmark',
      principles: [],
      notes: [canvasChoice.winner.id === 'canvas-neutral-off-white'
        ? 'Kompromi tercatat: prinsip starbucks warm cream digeser ke netral (bukan jejak hangat) karena brief menyukai netral/sejuk; trade-dress guard tidak kena (bukan hex persis brand mana pun).'
        : 'Kompromi tercatat: prinsip starbucks warm cream dipertahankan sebagai jejak (off-white hangat), bukan pernyataan krem; trade-dress guard tidak kena (bukan hex persis brand mana pun).'],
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
  // POOL tier (Fase 26): konsensus substitute dari nilai pool
  // tip-substitute-inter (sourced, airbnb + apple) — ambang >= 2 tetap.
  let typePool = false;
  if (interBrands.length < 2) {
    const poolInter = poolValueBrands(directionAxes, 'tipografi', 'tip-substitute-inter');
    if (poolInter.length >= 2) {
      interBrands = poolInter;
      typePool = true;
      poolNotes.push(`tipografi: POOL direction-axes.json (tip-substitute-inter — Inter disebut ${poolInter.join(' + ')}) — konsensus substitute Inter tidak tercapai di referensi terpilih maupun korpus`);
    }
  }
  if (interBrands.length < 2) {
    throw new Error(`reference-deal: hanya ${interBrands.length} referensi yang menyebut Inter sebagai substitute (butuh >= 2) — tidak bisa menurunkan tipografi satu-keluarga`);
  }
  let manropeBrands = substituteBrands('Manrope', selected);
  if (manropeBrands.length === 0) {
    const corpusManrope = substituteBrands('Manrope', allBrandRefs(brandsData));
    if (corpusManrope.length > 0) { manropeBrands = corpusManrope; fallbackNotes.push('tipografi: LY-FALLBACK lintas-korpus (Manrope tidak disebut referensi terpilih sebagai substitute)'); }
  }
  // POOL tier (Fase 26): Manrope dari nilai pool tip-substitute-manrope
  // (sourced, starbucks + cal) — ambang >= 1 tetap.
  if (manropeBrands.length === 0) {
    const poolManrope = poolValueBrands(directionAxes, 'tipografi', 'tip-substitute-manrope');
    if (poolManrope.length > 0) {
      manropeBrands = poolManrope;
      typePool = true;
      poolNotes.push(`tipografi: POOL direction-axes.json (tip-substitute-manrope — Manrope disebut ${poolManrope.join(' + ')}) — Manrope tidak disebut referensi terpilih maupun korpus sebagai substitute`);
    }
  }
  // (Manrope yang tidak disebut di tier mana pun BUKAN throw lagi:
  // kandidat lain (Nunito Sans) masih bisa menang lewat skor. Yang
  // melempar adalah: TIDAK ADA kandidat sama sekali — lihat di bawah.)
  // Fase 30 (judge Lensa Timur): GEIST juga ditandai binary
  // 'overused-font' (probed 14 Des 2026: "Primary font: geist" FAIL di
  // build nyata; Manrope + Nunito Sans PASS). Kandidat Geist Fase 28
  // tidak pernah di-probe terhadap binary sebelum masuk pool — cacat
  // mesin: board Lensa Timur disetujui operator dengan Geist, lalu
  // judge menolaknya di stage impeccable-binary. Geist kini DIEKSKLUSI
  // seperti Inter. Probe yang sama: Instrument Sans, Plus Jakarta
  // Sans, Space Grotesk juga FAIL overused-font (belum jadi kandidat);
  // DM Sans/Figtree/Outfit/Public Sans/Sora/Work Sans bersih.
  // Fase 27 Bagian 1 — PILIHAN keluarga font (bukan lagi "Inter konsensus
  // lalu diganti Manrope" yang tak terlihat): kandidat = keluarga yang
  // disebut sebagai substitute oleh >= 1 referensi (tier mana pun).
  // Urutan kandidat mengikuti urutan penyebutan di daftar substitute
  // starbucks ("substitutes Inter, Manrope, or Nunito Sans") — satu-
  // satunya daftar substitute eksplisit di korpus yang memuat ketiganya;
  // urutan ini yang memutus seri Manrope vs Nunito (keduanya refSupport
  // + corpusSupport sama). Gate keras: Inter DIEKSKLUSI (binary
  // overused-font, probed 13 Des 2026) — bukan di-skor. briefFit 0 semua
  // (tidak ada brief yang menyebut tipografi — dicatat, bukan diada-ada).
  // gateMargin n/a (tidak ada gate kontras/jarak untuk keluarga font).
  // Fase 28 (Pekerja B) — PERBAIKAN TIE-BREAK: Manrope vs Nunito seri
  // 3-3 (Kalimas) / 5-5 (Kopi) karena KEDUANYA hanya dibawa starbucks
  // (refSupport sama) dan korpusnya sama besar (4 brand -> band 1) —
  // pemenang diputus urutan kandidat, bukan bukti. Tidak ada sinyal
  // brief yang sahih untuk tipografi (feeling/colorNotes kedua brief
  // nyata tidak menyebut karakter huruf; leksikon "tegas/ramah" untuk
  // font adalah karangan — dicatat jujur, tidak dipakai). Perbaikan
  // lewat DUKUNGAN YANG BERBEDA PER BRIEF: kandidat keempat GEIST —
  // substitute eksplisit kedua di korpus (1win: "Substitute: Manrope
  // or Geist if Inter unavailable"; 11 brand menyebut Geist di
  // tipografi: vercel/v0 sebagai keluarga utama, monday/replicate/
  // resend/retool/squareup/supabase sebagai substitute) — corpusCount
  // 11 -> corpusSupport 2 (vs 1 Manrope/Nunito). Geist menang bila
  // Manrope/Nunito kehilangan keunggulan refSupport-nya, yaitu bila
  // referensi terpilih TIDAK membawa starbucks (mis. brief pembayaran:
  // squareup terpilih pertama, Geist refSupport 2 -> total 6 vs
  // Manrope/Nunito 1). Manrope tetap menang untuk Kalimas/Kopi
  // (starbucks terpilih -> refSupport 1/2 mengalahkan corpus Geist).
  const nunitoBrands = substituteBrands('Nunito', selected).length > 0
    ? substituteBrands('Nunito', selected)
    : substituteBrands('Nunito', allBrandRefs(brandsData));
  const geistBrands = substituteBrands('Geist', selected).length > 0
    ? substituteBrands('Geist', selected)
    : substituteBrands('Geist', allBrandRefs(brandsData));
  const typeCandidates = [
    { id: 'type-inter', family: 'Inter', carriers: interBrands, corpusCount: substituteBrands('Inter', allBrandRefs(brandsData)).length },
    { id: 'type-manrope', family: 'Manrope', carriers: manropeBrands, corpusCount: substituteBrands('Manrope', allBrandRefs(brandsData)).length },
    { id: 'type-nunito-sans', family: 'Nunito Sans', carriers: nunitoBrands, corpusCount: substituteBrands('Nunito', allBrandRefs(brandsData)).length },
    { id: 'type-geist', family: 'Geist', carriers: geistBrands, corpusCount: substituteBrands('Geist', allBrandRefs(brandsData)).length },
  ].filter((c) => c.carriers.length > 0 || c.corpusCount > 0)
    .map((c) => {
      if (c.family === 'Inter') {
        return { ...c, scores: null, total: null, excluded: 'binary overused-font (probed 13 Des 2026: "Primary font: inter" FAIL; Manrope PASS) — kandidat DIKELUARKAN, bukan di-skor' };
      }
      if (c.family === 'Geist') {
        return { ...c, scores: null, total: null, excluded: 'binary overused-font (probed 14 Des 2026 di judge Lensa Timur: "Primary font: geist" FAIL; Manrope + Nunito Sans PASS) — kandidat DIKELUARKAN, bukan di-skor' };
      }
      const scores = {
        briefFit: 0,
        refSupport: refSupportFor(selected, c.carriers.filter((b) => (selected ?? []).some((s) => s.brand === b))),
        corpusSupport: corpusBand(c.corpusCount),
        gateMargin: 0,
      };
      return { ...c, scores, total: totalOf(scores) };
    });
  const typeChoice = scoreCandidates(typeCandidates);
  if (!typeChoice.winner) {
    throw new Error('reference-deal: tidak ada kandidat keluarga font yang lolos gate keras (Inter dieksklusi binary overused-font; tidak ada substitute lain yang disebut referensi) — tidak bisa menurunkan tipografi satu-keluarga');
  }
  const typeFamily = typeChoice.winner.family;
  const weightFound = searchPrinciples(principles, corpusPrinciples, /weight \+ color at identical size|hierarchy.*weight/i);
  const modestFound = searchPrinciples(principles, corpusPrinciples, /typography can stay modest|h1 just 28px\/700/i);
  let weightColor = weightFound.matches;
  let modest = modestFound.matches;
  if (weightFound.fallback || modestFound.fallback) fallbackNotes.push('tipografi: LY-FALLBACK lintas-korpus (prinsip hierarki bobot+warna tidak ada di referensi terpilih)');
  // POOL tier (Fase 26): hierarki bobot+warna dari nilai pool
  // tip-h1-modest (sourced; statement starbucks-nya adalah prinsip yang
  // sama dengan yang dipakai jalur lama).
  if (weightColor.length === 0) {
    const poolWeight = poolMatches(directionAxes, 'tipografi', 'tip-h1-modest', /weight \+ color at identical size|hierarchy.*weight/i);
    const poolModest = poolMatches(directionAxes, 'tipografi', 'tip-h1-modest', /typography can stay modest|h1 just 28px\/700/i);
    if (poolWeight.length > 0) {
      weightColor = poolWeight;
      modest = poolModest;
      typePool = true;
      poolNotes.push('tipografi: POOL direction-axes.json (tip-h1-modest) — prinsip hierarki bobot+warna tidak ada di referensi terpilih maupun korpus');
    }
  }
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
    families: [typeFamily],
    displayWeight,
    h2Weight,
    scale: { basePx: 16, ratio: 1.25, h1: 'clamp(34px, 5.5vw, 54px)', h2: 'clamp(34px, 5.5vw, 54px)', display: 'clamp(34px, 5.5vw, 54px)' },
  };
  derivation.push({
    axis: 'type',
    value: `${typeFamily} (satu keluarga); H1 ${typeSystem.scale.h1} / ${displayWeight}; H2 ${typeSystem.scale.h2} / ${h2Weight} — ukuran sama, beda bobot + warna`,
    rule: 'TY-1/2/3: satu keluarga (substitute konsensus referensi — Inter >= 2 brand, dipakai Manrope karena Inter ditandai overused-font oleh binary); hierarki dari bobot + warna pada ukuran yang sama (starbucks); H1 modest (airbnb); bobot heading di-cap 500 oleh gate unslop U3',
    principles: cite([...weightColor, ...modest]),
    notes: [`Inter disebut sebagai substitute oleh: ${interBrands.join(', ')}`, `Manrope disebut sebagai substitute oleh: ${manropeBrands.join(', ')} (starbucks: "substitutes Inter, Manrope, or Nunito Sans")`, `Geist disebut sebagai substitute oleh: ${geistBrands.join(', ')} (1win: "Substitute: Manrope or Geist if Inter unavailable"; vercel/v0 memakai Geist sebagai keluarga utama) — corpusSupport 2 (11 brand) vs 1 Manrope/Nunito (4 brand); Geist DIEKSKLUSI binary overused-font (Fase 30) walau corpus-nya terbesar`, 'Inter FAIL binary overused-font (probed 13 Des 2026) dan Geist FAIL (probed 14 Des 2026, judge Lensa Timur); Manrope + Nunito Sans PASS — keluarga terpilih adalah anggota pool substitute yang lolos binary', 'displayWeight 700 (airbnb "Display 28px/700") di-cap 500 oleh unslop U3; h2Weight = displayWeight - 100 = 400 (langkah bobot dipertahankan)', ...(typePool ? ['POOL direction-axes.json: satu atau lebih bukti tipografi (konsensus Inter / Manrope / hierarki bobot+warna) dari nilai pool tip-substitute-inter / tip-substitute-manrope / tip-h1-modest — referensi terpilih maupun korpus tidak membawanya'] : []), 'briefFit 0 untuk semua kandidat keluarga font (tidak ada brief yang menyebut tipografi) — pemenang diputus refSupport + corpusSupport + urutan kandidat'],
    candidates: typeCandidates,
    choice: { winner: typeChoice.winner.id, tieBreak: typeChoice.tieBreak, weights: { ...CHOICE_WEIGHTS } },
  });

  // ---- Hero: foto memimpin, tipografi modest ------------------------------
  const photoLedFound = searchPrinciples(principles, corpusPrinciples, /photography carry visual weight|product speaks/i);
  let photoLed = photoLedFound.matches;
  if (photoLedFound.fallback) fallbackNotes.push('hero: LY-FALLBACK lintas-korpus (prinsip foto-memimpin tidak ada di referensi terpilih)');
  // POOL tier (Fase 26): foto-memimpin dari nilai pool
  // img-photo-carries-weight (HR-1, sourced; statement airbnb/apple-nya
  // adalah prinsip yang sama dengan yang dipakai jalur lama).
  let heroPool = false;
  if (photoLed.length === 0) {
    const poolLed = poolMatches(directionAxes, 'imagery', 'img-photo-carries-weight', /photography carry visual weight|product speaks/i);
    if (poolLed.length > 0) {
      photoLed = poolLed;
      heroPool = true;
      poolNotes.push('hero: POOL direction-axes.json (img-photo-carries-weight) — prinsip foto-memimpin tidak ada di referensi terpilih maupun korpus');
    }
  }
  if (photoLed.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip foto-memimpin (airbnb/apple) — tidak bisa menurunkan hero');
  }
  // Fase 28 — PILIHAN hero: kandidat WAJIB memakai id framing compiler
  // yang nyata (HERO_FRAMINGS di src/compiler/compile.mjs), bukan id
  // karangan. 'hero-split' / 'hero-asymmetric-40-60' (Fase 27) DIHAPUS:
  // keduanya bukan framing compiler — bukti split 7/5-6/6
  // (cal/claude/clay/clickhouse) + asymmetric (starbucks/openai/
  // pinterest/mastercard) kini mendukung SATU framing nyata,
  // editorial-asymmetric (kolom copy + kolom foto offset). Keputusan
  // eksklusi (lihat docs/qa/hero-moment-forms.md):
  // - monument-wordmark TETAP dieksklusi: signature Senja (wordmark
  //   raksasa) + melanggar H1 modest (HR-1).
  // - evidence-strip TETAP dieksklusi: hero v16 + pola Roda Pagi, dan
  //   pattern-nya sendiri mengukur hero loud-heavy (13 elemen keras di
  //   atas lipatan, 7/10 bukan 8/10) — fail-closed bila ragu.
  // - editorial-asymmetric BOLEH: komposisi split/asymmetric generik
  //   (8 brand korpus); identitas Arunika (charcoal field + foto
  //   full-height ber-gradien + proof badge + palet/tipe/copy) TIDAK
  //   disalin — palet/tipe/copy/foto datang dari deal.
  // - immersive-image BOLEH: komposisi foto-led generik (pattern
  //   hero-photo-human-moment: "pilih split atau immersive menurut
  //   kekuatan copy + aset"); signature Senja v41 adalah wordmark yang
  //   terjalin, bukan foto immersive-nya — renderer immersive tidak
  //   punya elemen wordmark.
  // - text-led BOLEH, dengan gate HR-1: bila foto adalah bukti kerja
  //   (photoCue 2) hero yang menaruh foto di bawah CTA melanggar HR-1
  //   -> DIKELUARKAN; bila brief menyatakan tidak ada foto
  //   (photosAvailable false) justru text-led satu-satunya yang bisa
  //   dirender jujur (tanpa TODO foto hero).
  // - demo-led / interaction-led DIKELUARKAN: butuh deklarasi
  //   hero.demo / hero.interaction yang tidak ada di brief — compiler
  //   merender kotak TODO di hero bila dipaksakan.
  // Gate per kandidat (gagal gate -> scores null, seperti kandidat
  // derivasi lain): (1) butuh foto hero tapi brief menyatakan tidak
  // ada foto (full-bleed/immersive/editorial); (2) text-led + foto
  // adalah bukti kerja (HR-1); (3) signature benchmark / tanpa
  // deklarasi (di atas). Guard pasca-pilihan hanya backstop: pemenang
  // harus ada di cermin HERO_FRAMINGS.
  const photoCue = briefPhotoCue(brief);
  const copyCue = briefCopyCue(brief);
  const hasPhoto = brief?.assets?.photosAvailable !== false;
  const patternsOf = (brand) => (brandsData?.brands ?? []).find((b) => b.brand === brand)?.layoutPatterns ?? [];
  const photoLedCarriers = [...new Set(photoLed.flatMap((m) => (m.sources ?? []).map((s) => s.brand)))].filter((b) => (selected ?? []).some((s) => s.brand === b));
  const photoLedCorpusCount = new Set(matchingPrinciples(corpusPrinciples, /photography carry visual weight|product speaks/i).flatMap((m) => (m.sources ?? []).map((s) => s.brand))).size;
  const splitAsymCarriers = (selected ?? []).filter((ref) => patternsOf(ref.brand).some((p) => /[67]\/[56] split|asymmetric/i.test(p))).map((s) => s.brand);
  const splitAsymCorpusCount = new Set((brandsData?.brands ?? []).filter((b) => (b.layoutPatterns ?? []).some((p) => /[67]\/[56] split|asymmetric/i.test(p))).map((b) => b.brand)).size;
  const noPhotoReason = 'butuh foto hero; brief menyatakan tidak ada foto (assets.photosAvailable false) — compiler merender TODO foto hero';
  const heroCandidates = [
    { id: 'full-bleed-photo', value: 'full-bleed-photo', provenance: 'HR-1: foto adalah ground, H1 modest menempel (airbnb/apple + korpus)', carriers: photoLedCarriers, corpusCount: photoLedCorpusCount, briefFit: photoCue, excluded: !hasPhoto ? noPhotoReason : null },
    { id: 'editorial-asymmetric', value: 'editorial-asymmetric (kolom copy + kolom foto offset)', provenance: 'split 7/5-6/6 (cal/claude/clay/clickhouse) + asymmetric (starbucks/openai/pinterest/mastercard) — komposisi generik, bukan bentuk Arunika', carriers: splitAsymCarriers, corpusCount: splitAsymCorpusCount, briefFit: copyCue, excluded: !hasPhoto ? noPhotoReason : null },
    { id: 'immersive-image', value: 'immersive-image (satu foto dominan 70vh, copy rendah menempel)', provenance: 'HR-1 + pattern hero-photo-human-moment (pilih split atau immersive menurut kekuatan copy + aset)', carriers: photoLedCarriers, corpusCount: photoLedCorpusCount, briefFit: photoCue, excluded: !hasPhoto ? noPhotoReason : null },
    { id: 'text-led', value: 'text-led (copy memimpin, foto sebagai band di bawah CTA)', provenance: 'scaffold narrative compiler (compile.mjs: text-led hero — foto menjadi band di bawah copy)', carriers: [], corpusCount: 0, briefFit: copyCue, excluded: (hasPhoto && photoCue === 2) ? 'HR-1: foto adalah bukti kerja (photoCue 2) — hero copy-led menaruh foto di bawah CTA, foto tidak memimpin' : null },
    { id: 'monument-wordmark', value: 'monument-wordmark (wordmark raksasa di atas foto)', provenance: 'Senja (benchmark) — signature wordmark', carriers: [], corpusCount: 0, briefFit: 0, excluded: 'signature benchmark Senja (wordmark raksasa) + melanggar H1 modest (HR-1) — kandidat DIKELUARKAN' },
    { id: 'evidence-strip', value: 'evidence-strip (H1 janji + strip fakta + pill live)', provenance: 'v16 (benchmark) + pola Roda Pagi — hero loud-heavy terukur (13 elemen keras, 7/10)', carriers: [], corpusCount: 0, briefFit: 0, excluded: 'hero benchmark v16 / pola Roda Pagi (loud-heavy terukur) — kandidat DIKELUARKAN (fail-closed)' },
    { id: 'demo-led', value: 'demo-led (demo hidup di hero)', provenance: 'compiler framing demo-led', carriers: [], corpusCount: 0, briefFit: 0, excluded: 'butuh deklarasi hero.demo yang tidak ada di brief — compiler merender kotak TODO di hero bila dipaksakan' },
    { id: 'interaction-led', value: 'interaction-led (elemen interaktif di hero)', provenance: 'compiler framing interaction-led', carriers: [], corpusCount: 0, briefFit: 0, excluded: 'butuh deklarasi hero.interaction yang tidak ada di brief — compiler merender kotak TODO di hero bila dipaksakan' },
  ].map((c) => {
    if (c.excluded) {
      return { ...c, scores: null, total: null };
    }
    const { excluded, ...scored } = c;
    const scores = { briefFit: scored.briefFit, refSupport: refSupportFor(selected, scored.carriers), corpusSupport: corpusBand(scored.corpusCount), gateMargin: 0 };
    return { ...scored, scores, total: totalOf(scores) };
  });
  const heroChoice = scoreCandidates(heroCandidates);
  if (!heroChoice.winner) {
    throw new Error('reference-deal: tidak ada kandidat hero yang lolos gate keras — tidak bisa menurunkan hero');
  }
  if (!COMPILER_HERO_FRAMINGS.includes(heroChoice.winner.id)) {
    throw new Error(`reference-deal: pemenang hero ${heroChoice.winner.id} tidak didukung compiler (cermin HERO_FRAMINGS: ${COMPILER_HERO_FRAMINGS.join(', ')}) — tambah framing dulu sebelum kandidat ini bisa menang`);
  }
  const HERO_FORM_RULES = {
    'full-bleed-photo': 'foto adalah ground, H1 modest menempel di atasnya',
    'editorial-asymmetric': 'kolom copy + kolom foto offset — split/asymmetric dari korpus',
    'immersive-image': 'satu foto dominan, copy rendah menempel di atasnya',
    'text-led': 'copy memimpin, foto (bila ada) sebagai band di bawah CTA',
  };
  derivation.push({
    axis: 'hero',
    value: heroChoice.winner.id,
    rule: `HR-1: foto memimpin, H1 modest (airbnb: photography carries weight, typography modest; apple: UI recedes so the product speaks). Pemenang ${heroChoice.winner.id} — ${HERO_FORM_RULES[heroChoice.winner.id]}. BUKAN monument-wordmark (Senja: wordmark raksasa, melanggar H1 modest) atau evidence-strip (v16: hero loud-heavy terukur).`,
    principles: cite(photoLed),
    notes: ['H1 modest (sama ukuran dengan H2, 500) — bukan wordmark raksasa, bukan display 84-120px', ...(heroChoice.winner.id === 'editorial-asymmetric' ? ['Komposisi split/asymmetric dari korpus (bukan bentuk Arunika: palet/tipe/copy/foto dari deal)'] : []), ...(heroPool ? ['POOL direction-axes.json: bukti foto-memimpin dari img-photo-carries-weight (HR-1) — referensi terpilih maupun korpus tidak membawanya'] : [])],
    candidates: heroCandidates,
    choice: { winner: heroChoice.winner.id, tieBreak: heroChoice.tieBreak, weights: { ...CHOICE_WEIGHTS } },
  });

  // ---- Momen: galeri sebagai kedalaman ------------------------------------
  const photoDepthFound = searchPrinciples(principles, corpusPrinciples, /depth from photography|shadow.*product imagery/i);
  let photoDepth = photoDepthFound.matches;
  if (photoDepthFound.fallback) fallbackNotes.push('momen: LY-FALLBACK lintas-korpus (prinsip kedalaman-dari-foto tidak ada di referensi terpilih)');
  // POOL tier (Fase 26): kedalaman-dari-foto dari nilai pool
  // img-depth-from-photo (sourced; statement airbnb/apple-nya adalah
  // prinsip yang sama dengan yang dipakai jalur lama).
  let momentPool = false;
  if (photoDepth.length === 0) {
    const poolDepth = poolMatches(directionAxes, 'imagery', 'img-depth-from-photo', /depth from photography|shadow.*product imagery/i);
    if (poolDepth.length > 0) {
      photoDepth = poolDepth;
      momentPool = true;
      poolNotes.push('momen: POOL direction-axes.json (img-depth-from-photo) — prinsip kedalaman-dari-foto tidak ada di referensi terpilih maupun korpus');
    }
  }
  const galleryNeeded = brief?.features?.galleryNeeded !== false;
  if (photoDepth.length === 0) {
    throw new Error('reference-deal: tidak ada prinsip kedalaman-dari-foto — tidak bisa menurunkan momen');
  }
  if (!galleryNeeded) {
    throw new Error('reference-deal: momen galeri butuh galeri (brief.features.galleryNeeded) — brief ini tidak membutuhkannya');
  }
  // Fase 28 — PILIHAN momen: kandidat WAJIB memakai id momen yang
  // terikat compiler (MOMENT_GALLERY_FORMS), bukan id karangan.
  // 'gallery-grid' TETAP BUKAN kandidat (koreksi Fase 27: pola LAYOUT
  // galeri, bukan momen orkestrasi — category error bila dinaikkan;
  // susunan grid hidup di komposisi/layout, bukan sumbu momen).
  // Keputusan eksklusi (lihat docs/qa/hero-moment-forms.md):
  // - horizontal-gallery BOLEH (membalik eksklusi id Fase 27): bentuk
  //   scroll-snap generik (pattern horizontal-scroll-gallery
  //   terverifikasi + rail horizontal-scroll nike di korpus); yang
  //   dipakai v16 adalah BENTUKNYA, bukan identitasnya — identitas v16
  //   (screenshot Roda Pagi + palet/tipe/copy) tidak disalin. Eksklusi
  //   berbasis id-sama-dengan-benchmark terbukti terlalu luas: ia akan
  //   melarang full-bleed-photo juga (framing Roda Pagi) — aturan yang
  //   benar adalah kekuatan identitas, bukan kesamaan id. briefFit-nya
  //   dari bukti foto (jumlah foto >= 4 -> 2, galeri sebagai perjalanan
  //   panel; cue foto saja -> 1), BUKAN dari galleryNeeded (itu sudah
  //   gate di atas — brief tanpa cue foto tidak boleh dimenangkan
  //   bentuk galeri hanya karena galeri diminta).
  // - feature-gallery BARU (Fase 28): satu foto utama lebar penuh +
  //   grid pendukung, semua lightbox (renderer feature-grid di
  //   compile.mjs, mengikat binding C-18 yang sama dengan lightbox;
  //   tanpa CSS baru — span grid-column inline di renderer).
  //   Provenance: dji "large photo gallery left" + meta "hero gallery
  //   ~58%" (layoutPatterns korpus).
  // - scroll-progress TETAP dieksklusi: momen v13 + chrome (progress
  //   bar), bukan kedalaman-dari-foto (MO-1) + tidak ada binding galeri.
  // - scrollytelling-process DIEKSLUSI: momen proses Arunika (sticky
  //   scrollytelling) — BUKAN momen galeri; mengikatnya ke galleryForm
  //   adalah category error yang sama dengan gallery-grid.
  // - mockup-grid TIDAK jadi momen: bentuk galeri untuk screenshot
  //   (mockup device) — tidak jujur untuk foto (whenNotToUse pattern
  //   photoswipe-lightbox-gallery).
  const depthCarriers = [...new Set(photoDepth.flatMap((m) => (m.sources ?? []).map((s) => s.brand)))].filter((b) => (selected ?? []).some((s) => s.brand === b));
  const depthCorpusCount = new Set(matchingPrinciples(corpusPrinciples, /depth from photography|shadow.*product imagery/i).flatMap((m) => (m.sources ?? []).map((s) => s.brand))).size;
  const photoCount = Number(brief?.assets?.photos);
  const horizCarriers = (selected ?? []).filter((ref) => patternsOf(ref.brand).some((p) => /horizontal-scroll/i.test(p))).map((s) => s.brand);
  const horizCorpusCount = new Set((brandsData?.brands ?? []).filter((b) => (b.layoutPatterns ?? []).some((p) => /horizontal-scroll/i.test(p))).map((b) => b.brand)).size;
  const leadCarriers = (selected ?? []).filter((ref) => patternsOf(ref.brand).some((p) => /large photo gallery|hero gallery/i.test(p))).map((s) => s.brand);
  const leadCorpusCount = new Set((brandsData?.brands ?? []).filter((b) => (b.layoutPatterns ?? []).some((p) => /large photo gallery|hero gallery/i.test(p))).map((b) => b.brand)).size;
  const momentCandidates = [
    { id: 'lightbox-gallery', value: 'lightbox-gallery', provenance: 'MO-1: kedalaman dari foto, bukan chrome (airbnb/apple)', carriers: depthCarriers, corpusCount: depthCorpusCount, briefFit: galleryNeeded ? photoCue : 0, excluded: null },
    { id: 'horizontal-gallery', value: 'horizontal-gallery (galeri horizontal scroll-snap bernomor)', provenance: 'pattern horizontal-scroll-gallery (terverifikasi, render + ukur) + rail horizontal-scroll nike di korpus', carriers: horizCarriers, corpusCount: horizCorpusCount, briefFit: galleryNeeded ? (Number.isInteger(photoCount) && photoCount >= 4 ? 2 : (photoCue >= 1 ? 1 : 0)) : 0, excluded: null },
    { id: 'feature-gallery', value: 'feature-gallery (satu foto utama lebar penuh + grid pendukung, semua lightbox)', provenance: 'dji "large photo gallery left" + meta "hero gallery ~58%" (layoutPatterns korpus)', carriers: leadCarriers, corpusCount: leadCorpusCount, briefFit: galleryNeeded ? photoCue : 0, excluded: null },
    { id: 'scroll-progress', value: 'scroll-progress (progress bar scroll)', provenance: 'v13 (benchmark) — momen turunan referensi versi sebelumnya', carriers: [], corpusCount: 0, briefFit: 0, excluded: 'momen benchmark v13 + chrome (progress bar), bukan kedalaman-dari-foto (MO-1) + tidak ada binding galeri — kandidat DIKELUARKAN' },
    { id: 'scrollytelling-process', value: 'scrollytelling-process (proses sticky scrollytelling)', provenance: 'Arunika (benchmark) — momen proses, bukan galeri', carriers: [], corpusCount: 0, briefFit: 0, excluded: 'momen proses benchmark (Arunika), BUKAN momen galeri — mengikatnya ke galleryForm adalah category error — kandidat DIKELUARKAN' },
  ].map((c) => {
    if (c.excluded) {
      return { ...c, scores: null, total: null };
    }
    const { excluded, ...scored } = c;
    const scores = { briefFit: scored.briefFit, refSupport: refSupportFor(selected, scored.carriers), corpusSupport: corpusBand(scored.corpusCount), gateMargin: 0 };
    return { ...scored, scores, total: totalOf(scores) };
  });
  const momentChoice = scoreCandidates(momentCandidates);
  if (!momentChoice.winner) {
    throw new Error('reference-deal: tidak ada kandidat momen yang lolos gate keras — tidak bisa menurunkan momen');
  }
  if (!COMPILER_MOMENT_GALLERY_FORMS[momentChoice.winner.id]) {
    throw new Error(`reference-deal: pemenang momen ${momentChoice.winner.id} tidak terikat compiler (cermin MOMENT_GALLERY_FORMS: ${Object.keys(COMPILER_MOMENT_GALLERY_FORMS).join(', ')}) — tambah binding dulu sebelum kandidat ini bisa menang`);
  }
  const MOMENT_FORM_RULES = {
    'lightbox-gallery': 'lightbox galeri (PhotoSwipe) — foto dibuka ukuran penuh',
    'horizontal-gallery': 'galeri horizontal scroll-snap bernomor — galeri sebagai perjalanan',
    'feature-gallery': 'galeri feature-led — satu foto utama lebar penuh + grid pendukung, semua lightbox',
  };
  const MOMENT_FORM_NOTES = {
    'lightbox-gallery': 'Direalisasikan compiler lewat binding C-18 (momen -> lightbox-grid) + pattern photoswipe-lightbox-gallery + section galeri',
    'horizontal-gallery': 'Direalisasikan compiler lewat binding C-18 (momen -> horizontal-scroll, scroll-snap tanpa JS) + section galeri',
    'feature-gallery': 'Direalisasikan compiler lewat binding C-18 Fase 28 (momen -> feature-grid) + pattern photoswipe-lightbox-gallery + section galeri',
  };
  const MOMENT_DEAL_NAMES = {
    'lightbox-gallery': 'PhotoSwipe lightbox gallery',
    'horizontal-gallery': 'Horizontal-scroll gallery',
    'feature-gallery': 'Feature-led gallery (PhotoSwipe lightbox)',
  };
  derivation.push({
    axis: 'moment',
    value: momentChoice.winner.id,
    rule: `MO-1: kedalaman datang dari foto, bukan chrome (airbnb: depth from photography; apple: one shadow reserved for product imagery). Pemenang ${momentChoice.winner.id} — ${MOMENT_FORM_RULES[momentChoice.winner.id]}. BUKAN scroll-progress (v13: chrome, bukan foto) atau scrollytelling-process (Arunika: momen proses, bukan galeri).`,
    principles: cite(photoDepth),
    notes: [MOMENT_FORM_NOTES[momentChoice.winner.id], ...(momentPool ? ['POOL direction-axes.json: bukti kedalaman-dari-foto dari img-depth-from-photo — referensi terpilih maupun korpus tidak membawanya'] : [])],
    candidates: momentCandidates,
    choice: { winner: momentChoice.winner.id, tieBreak: momentChoice.tieBreak, weights: { ...CHOICE_WEIGHTS } },
  });

  // ---- Slot baru Fase 27 Bagian 4 (hanya bila pool dimuat) -----------
  // deriveDealSlots mengembalikan null tanpa pool — deal + derivation
  // tetap bentuk v1 persis (slot tidak ada, bukan null). Dengan pool,
  // tiga entri derivasi (anatomy/motion/density) ditambahkan setelah
  // moment, sebelum layout.
  const slots = deriveDealSlots({ selected, directionAxes, brief });
  if (slots) derivation.push(...slots.derivation);

  // ---- Layout: komposisi + grid + ritme spacing (deriveLayout) -----------
  // Sumbu layout diturunkan oleh deriveLayout() di atas — dipakai juga oleh
  // jalur katalog opt-in di direction.mjs (Fase 24 C-14), jadi satu-satunya
  // sumber layout turunan referensi tinggal di satu tempat.
  const { layout, derivation: layoutDerivation } = deriveLayout({ selected, principles, brief, brandsData, referenceIndex, directionAxes });
  derivation.push(...layoutDerivation);
  // Catatan fallback lintas-korpus dikumpulkan jadi satu entri derivasi
  // agar board/gate bisa melihatnya tanpa membaca tiap sumbu.
  // POOL (Fase 26): catatan pool digabung ke entri yang sama (notes
  // berawalan POOL) — satu tempat untuk semua fallback, korpus + pool.
  if (fallbackNotes.length > 0 || poolNotes.length > 0) {
    const valueParts = [];
    if (fallbackNotes.length > 0) valueParts.push(`${fallbackNotes.length} sumbu dari korpus`);
    if (poolNotes.length > 0) valueParts.push(`${poolNotes.length} sumbu dari pool`);
    derivation.push({
      axis: 'ly-fallback',
      value: valueParts.join(' + '),
      rule: 'LY-FALLBACK: tiap sumbu dicari di referensi terpilih dulu; bila kosong, di seluruh korpus dengan aturan + ambang yang sama (one-accent >= 2, gutter >= 2); fallback dicatat, bukan disembunyikan; korpus kosong tetap THROW'
        + (poolNotes.length > 0 ? ' POOL (Fase 26): bila korpus pun kosong/tidak tersedia, sumbu dicari di pool tambang data/direction-axes.json (nilai berprovenance, status sourced, ambang sama) — pemakaian pool dicatat di notes berawalan POOL; pool kosong tetap THROW.' : ''),
      principles: [],
      notes: [...fallbackNotes, ...poolNotes],
    });
  }

  const slug = String(brief?.business?.shortName ?? brief?.business?.name ?? 'site')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'site';
  const deal = {
    palette: { id: `ref-derived:${slug}`, name: `Palet turunan referensi ${slug}`, tokens, source: 'reference-deal.mjs (disintesis dari prinsip, bukan katalog)' },
    typePairing: { id: `ref-derived:${slug}`, display: typeFamily, text: typeFamily, source: typeFamily === 'Manrope' ? 'reference-deal.mjs (substitute konsensus referensi; Inter diganti Manrope karena binary overused-font)' : `reference-deal.mjs (substitute konsensus referensi; pemenang pilihan kandidat ${typeFamily} — Inter dieksklusi binary overused-font)` },
    hero: { id: heroChoice.winner.id, name: heroChoice.winner.id, source: 'reference-deal.mjs' },
    moment: { id: momentChoice.winner.id, name: MOMENT_DEAL_NAMES[momentChoice.winner.id], source: 'reference-deal.mjs' },
    // Slot Fase 27 Bagian 4 — hanya bila pool dimuat (slots null tanpa
    // pool -> kunci tidak ada, bentuk deal v1 dipertahankan persis).
    ...(slots ? { anatomy: slots.anatomy, motion: slots.motion, density: slots.density } : {}),
    typeSystem,
    layout,
  };
  return { deal, derivation };
}
