#!/usr/bin/env node
/**
 * parse-interview.mjs — ADES Fase 21 Pekerja A.
 *
 * Menerjemahkan hasil wawancara klien (teks bebas / catatan / transkrip,
 * input sebagai file teks) menjadi brief terstruktur (JSON, mengikuti
 * bentuk brief Pilot 1 — schemas/brief-v1.schema.json).
 *
 * DETERMINISTIK dan BERBASIS ATURAN (regex + pencocokan kata kunci
 * Indonesia). TIDAK memanggil AI eksternal. Field yang tidak bisa
 * diekstrak dari teks = TIDAK ADA di brief dan tercatat di `missing`
 * + `clarifications` — BUKAN dikarang/ditebak.
 *
 * Output adalah DRAFT brief, bukan brief-v1 yang valid: field wajib
 * skema yang masih missing (mis. content.h1Lines, hours lengkap)
 * harus dijawab lewat `clarifications` dulu sebelum draft ini dipakai
 * sebagai brief. Kunci non-skema (references, features, contact,
 * audience, assets, missing, clarifications, _meta) adalah metadata
 * parse, bukan bagian brief-v1.
 *
 * Pemakaian:
 *   node scripts/parse-interview.mjs <wawancara.txt> [--out brief.json]
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_QUESTIONS_PATH = path.join(REPO_ROOT, 'data', 'interview-questions.json');

/** Daftar pertanyaan wawancara baku (data/interview-questions.json). */
export function loadInterviewQuestions(questionsPath = DEFAULT_QUESTIONS_PATH) {
  try {
    return JSON.parse(readFileSync(questionsPath, 'utf8')).questions ?? [];
  } catch {
    return [];
  }
}

const QUESTIONS = loadInterviewQuestions();
const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

/**
 * Jawaban terstruktur "Q<n>: ..." dipetakan ke label baku pertanyaan itu
 * (mis. "Q1: Kopi Senja" -> "Nama usaha: Kopi Senja") supaya mengalir
 * lewat ekstraksi label yang sama dengan jawaban teks bebas.
 */
export function expandQuestionIds(text, questions = QUESTIONS) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return String(text ?? '').split(/\r?\n/).map((line) => {
    const m = line.match(/^\s*\[?(Q\d{1,2})\b[\].:)]?\s+(.*)$/);
    if (!m) return line;
    const q = byId.get(m[1]);
    if (!q || !m[2].trim()) return line;
    return `${q.label}: ${m[2]}`;
  }).join('\n');
}

function getPath(obj, dotPath) {
  return String(dotPath).split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
}

function isPresent(value) {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

// ------------------------------------------------------------ utilitas -----
const DAYS_ID = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', "jum'at", 'sabtu', 'minggu'];
const CITIES_ID = ['surabaya', 'jakarta', 'bandung', 'medan', 'semarang', 'makassar', 'yogyakarta', 'jogja', 'malang', 'bogor', 'depok', 'tangerang', 'bekasi', 'denpasar', 'balikpapan', 'palembang', 'batam', 'pekanbaru', 'solo', 'sidoarjo', 'gresik', 'kediri', 'blitar', 'madiun', 'cirebon', 'purwokerto', 'pontianak', 'banjarmasin', 'manado', 'padang', 'lampung', 'banda aceh', 'kupang', 'jayapura', 'bali'];

const KIND_KEYWORDS = [
  [/barbershop|pangkas rambut|tukang cukur/i, 'Barbershop'],
  [/bengkel sepeda/i, 'Bengkel sepeda'],
  [/bengkel (motor|mobil)?/i, 'Bengkel'],
  [/kedai kopi|coffee shop|kopi/i, 'Kedai kopi'],
  [/laundry|cuci (baju|pakaian)/i, 'Laundry'],
  [/salon (kecantikan)?|barbershop/i, 'Salon'],
  [/toko roti|bakery/i, 'Toko roti'],
  [/restoran|rumah makan|warteg|warung makan/i, 'Restoran'],
  [/toko bunga|florist/i, 'Toko bunga'],
  [/fotografer|studio foto/i, 'Fotografi'],
  [/jasa (desain|pembuatan) (website|landing page|web)/i, 'Jasa pembuatan landing page'],
  [/klinik (gigi|kecantikan)?/i, 'Klinik'],
  [/apotek|farmasi/i, 'Apotek'],
  [/toko (online|kelontong)?/i, 'Toko'],
  [/kos[- ]?kosan|penginapan|guest house/i, 'Penginapan'],
  [/kursus|bimbel|les privat/i, 'Kursus'],
  [/gym|fitness/i, 'Gym'],
  [/petshop|pet shop/i, 'Pet shop'],
];

const STYLE_KEYWORDS = ['minimalis', 'modern', 'mewah', 'elegan', 'hangat', 'cerah', 'gelap', 'klasik', 'natural', 'ceria', 'playful', 'maskulin', 'feminin', 'premium', 'sederhana', 'terang'];

const SECTION_KEYWORDS = [
  [/galeri/i, 'galeri'],
  [/testimoni/i, 'testimoni'],
  [/(faq|pertanyaan umum|pertanyaan yang sering)/i, 'faq'],
  [/(daftar )?harga|pricing/i, 'harga'],
  [/tentang kami/i, 'tentang'],
  [/(cara kerja|langkah-langkah|tahapan)/i, 'cara-kerja'],
  [/kontak/i, 'kontak'],
  [/(lokasi|peta)/i, 'lokasi'],
  [/(booking|reservasi)/i, 'booking'],
  [/\bform\b/i, 'form'],
];

function clean(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim();
}

function stripBullet(line) {
  return clean(line.replace(/^[-*•\d]+[.)]?\s*/, ''));
}

function parsePriceIdr(raw) {
  const s = clean(raw).toLowerCase().replace(/^rp\s?/, '');
  let mult = 1;
  let num = s;
  if (/jt|juta/.test(num)) { mult = 1_000_000; num = num.replace(/jt|juta/g, ''); }
  else if (/rb|ribu/.test(num)) { mult = 1_000; num = num.replace(/rb|ribu/g, ''); }
  const digits = num.replace(/[^0-9]/g, '');
  if (!digits) return null;
  return parseInt(digits, 10) * mult;
}

function normalizePhone(raw) {
  const digits = String(raw).replace(/[^\d+]/g, '');
  if (/^08\d{7,11}$/.test(digits)) return `+62 ${digits.slice(1)}`;
  if (/^628\d{7,11}$/.test(digits)) return `+${digits}`;
  if (/^\+628\d{7,11}$/.test(digits)) return digits;
  return null;
}

// ------------------------------------------------------- ekstraksi label ---
// Baris "Label: nilai" — sumber paling andal; label dicocokkan longgar.
function labeledLines(lines) {
  const out = [];
  for (const line of lines) {
    const m = line.match(/^([^:\n]{2,40})\s*[:：]\s*(.+)$/);
    if (m) out.push({ label: m[1].trim().toLowerCase(), value: clean(m[2]) });
  }
  return out;
}

function labelValue(labeled, ...keys) {
  const hit = labeled.find(({ label }) => keys.some((k) => label.includes(k)));
  return hit ? hit.value : null;
}

// ------------------------------------------------------------ parser -------
export function parseInterview(text, opts = {}) {
  const source = opts.source ?? 'wawancara.txt';
  const sourceFormat = path.extname(source).toLowerCase() === '.pdf' ? 'pdf' : 'text';
  const questions = opts.questions ?? QUESTIONS;
  const raw = expandQuestionIds(String(text ?? ''), questions);
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const labeled = labeledLines(lines);
  const joined = lines.join('\n');

  // Pelacak kualitas ekstraksi — dipakai laporan interview di akhir.
  const ambiguousFields = new Set(); // nilai ada tapi dari sinyal lemah / sebagian
  const explicitNone = new Set(); // dijawab eksplisit "tidak ada" (bukan missing)
  const featureMentions = new Set(); // topik fungsional disebut (ya/tidak tetap jawaban)

  const brief = {};
  const missing = [];
  const clarifications = [];
  const features = { booking: false, wants3d: false, wantsPin: false, pinVetoed: false, wantsMarquee: false, needsMap: false, galleryNeeded: false, sections: [] };
  const ensureDirection = () => { brief.direction = brief.direction ?? {}; return brief.direction; };
  const ensureEvidence = () => { brief.evidence = brief.evidence ?? {}; return brief.evidence; };
  const ensureConstraints = () => { brief.constraints = brief.constraints ?? {}; return brief.constraints; };

  // ---- business.name ----
  let name = labelValue(labeled, 'nama usaha', 'nama bisnis', 'nama toko', 'nama brand', 'nama warung', 'nama salon', 'nama barbershop', 'nama kafe', 'nama kedai', 'nama bengkel', 'nama klinik', 'nama usaha/bisnis');
  if (!name) {
    const m = joined.match(/(?:usaha|bisnis|toko|brand|barbershop|bengkel|kafe|kedai)\s+(?:kami\s+)?(?:bernama|namanya)\s+["“']?([^"”'\n,]{2,60})["”']?/i);
    if (m) { name = clean(m[1]); ambiguousFields.add('business.name'); } // pola kalimat, bukan label eksplisit
  }
  if (name) {
    brief.business = { name };
  }

  // ---- business.kind ----
  let kind = labelValue(labeled, 'jenis usaha', 'bidang usaha', 'bidang', 'jenis bisnis');
  if (!kind) {
    const hit = KIND_KEYWORDS.find(([re]) => re.test(joined));
    if (hit) { kind = hit[1]; ambiguousFields.add('business.kind'); } // tebak dari kata kunci, bukan pernyataan eksplisit
  }
  if (kind) {
    brief.business = { ...(brief.business ?? {}), kind: clean(kind) };
  }

  // ---- business.city / address ----
  const address = labelValue(labeled, 'alamat', 'lokasi');
  if (address) {
    brief.business = { ...(brief.business ?? {}), address };
  }
  let city = labelValue(labeled, 'kota');
  if (!city) {
    const m = joined.match(/\bdi\s+(Jl\.?\s[^,\n]{3,60})/i);
    if (m && address === null) brief.business = { ...(brief.business ?? {}), address: clean(m[1]) };
    const cm = joined.match(new RegExp(`\\bdi\\s+(${CITIES_ID.join('|')})\\b`, 'i'));
    if (cm) city = cm[1].toLowerCase().replace(/^./, (c) => c.toUpperCase());
    if (!city) {
      const km = joined.match(/\bkota\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/);
      if (km) city = km[1];
    }
  }
  if (city) brief.business = { ...(brief.business ?? {}), city };
  if (brief.business && !brief.business.name && !brief.business.kind && !brief.business.city && !brief.business.address) {
    delete brief.business;
  }

  // ---- contact ----
  const contact = {};
  const phoneM = joined.match(/(\+?62[\s\-]?8\d[\d\s\-]{7,13}|08[\d\s\-]{8,13})/);
  if (phoneM) {
    const norm = normalizePhone(phoneM[1]);
    if (norm) contact.whatsapp = norm;
  }
  const emailM = joined.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (emailM) contact.email = emailM[0];
  else if (/email\s*[:：]?\s*(tidak ada|belum ada|tidak punya|tidak ada email)/i.test(joined)) {
    contact.email = null;
    explicitNone.add('contact.email');
  }
  // "Tidak ada" eksplisit dicek DULU — kalau tidak, regex handle di bawah
  // menangkap kata setelah "Instagram:" (temuan proof run Pilot 1, Fase 21:
  // "Akun Instagram: tidak ada" dibaca sebagai handle "@tidak").
  if (/instagram\s*[:：]?\s*(tidak ada|belum ada|tidak punya)/i.test(joined)) {
    contact.instagram = null;
    explicitNone.add('contact.instagram');
  } else {
    const igM = joined.match(/(?:instagram|ig)\s*[:@]?\s*@?([A-Za-z0-9._]{3,30})/i);
    if (igM && !/^(kami|ada|punya|tersedia|tidak|yang|belum|bila|jawab|boleh|ditampilkan)$/i.test(igM[1])) contact.instagram = `@${igM[1]}`;
  }
  const webM = joined.match(/https?:\/\/[^\s,)]+/i);
  if (webM) contact.website = webM[0];
  if (Object.keys(contact).length > 0) brief.contact = contact;

  // ---- services (+ harga) ----
  const services = [];
  const layananIdx = lines.findIndex((l) => /^(layanan|produk|jasa|harga|menu|paket)\s*[:：]/i.test(l));
  const serviceLines = [];
  if (layananIdx >= 0) {
    const first = lines[layananIdx];
    const afterColon = first.replace(/^[^:：]+[:：]\s*/, '');
    if (afterColon) serviceLines.push(afterColon);
    for (let i = layananIdx + 1; i < lines.length; i++) {
      const l = lines[i];
      if (/^[a-z][a-z ]{2,30}\s*[:：]\s*\S/i.test(l) && !/rp\s?[\d.,]/i.test(l) && !/^[-*•]/.test(l)) break; // header baru
      if (/^(catatan|target|gaya|nuansa|referensi|kontak|jam|alamat|nama|jenis)/i.test(l)) break;
      serviceLines.push(l);
    }
  }
  for (const rawLine of serviceLines) {
    const line = stripBullet(rawLine);
    if (!line) continue;
    if (line.includes('?')) continue; // baris pertanyaan ("Apakah ada paket...?") bukan layanan
    if (/:\s*(tidak ada|tidak|belum ada|tidak punya)\s*$/i.test(line)) continue; // jawaban "tidak ada" ("Paket/promo: tidak ada") bukan layanan
    // Satu baris bisa berisi beberapa layanan ber-harga ("Kopi tubruk Rp15.000, V60 Rp25.000").
    const parts = (line.match(/rp\s?[\d.,]+\s*(?:jt|juta|rb|ribu)?/gi) ?? []).length >= 2
      ? line.split(',').map(clean).filter(Boolean)
      : [line];
    for (const part of parts) {
      const priceM = part.match(/(rp\s?[\d.,]+\s*(?:jt|juta|rb|ribu)?)/i);
      if (priceM) {
        const priceIdr = parsePriceIdr(priceM[1]);
        const svcName = clean(part.slice(0, priceM.index).replace(/[-–—:]+$/, ''));
        if (svcName && priceIdr !== null) services.push({ name: svcName, priceIdr });
      } else if (part.includes(',')) {
        for (const sub of part.split(',')) {
          const n = clean(sub);
          if (n.length >= 3) services.push({ name: n });
        }
      } else if (part.length >= 3 && part.length <= 80) {
        services.push({ name: part });
      }
    }
  }
  // Layanan tanpa harga di baris terpisah: "Layanan: potong rambut, cukur"
  if (services.length === 0 && layananIdx >= 0) {
    const v = labelValue(labeled, 'layanan', 'produk', 'jasa');
    if (v) {
      for (const part of v.split(/[,;]/)) {
        const n = clean(part);
        if (n.length >= 3) services.push({ name: n });
      }
    }
  }
  const priced = services.filter((s) => typeof s.priceIdr === 'number');
  if (services.length > 0) {
    brief.services = services;
    if (priced.length === 0) { missing.push('services.priceIdr'); ambiguousFields.add('services'); } // layanan ada, harga belum terjawab
  }

  // ---- hours ----
  const hours = {};
  // Rentang jam: "08.00-17.00" atau "8-17". Batas digit di kedua ujung
  // WAJIB — tanpa itu, fragmen nomor telepon ikut tercocok (temuan proof
  // run Pilot 1, Fase 21: "812-4602" dari nomor WA dibaca sebagai
  // openHour=12, closeHour=NaN). closeHour regex ke-2 ada di grup 2,
  // bukan grup 3 (dulu parseInt(undefined) = NaN -> null di JSON).
  const timeRange = joined.match(/(?<![\d])(\d{1,2})[.:](\d{2})\s*(?:-|–|s\/d|sampai)\s*(\d{1,2})[.:](\d{2})(?![\d])/)
    || joined.match(/(?<![\d])(\d{1,2})\s*(?:-|–|s\/d|sampai)\s*(\d{1,2})(?!\s*hari\b)(?![\d])\s*(?:wib|wita|wit)?/i);
  if (timeRange) {
    const openHour = parseInt(timeRange[1], 10);
    const closeHour = parseInt(timeRange[3] ?? timeRange[2], 10);
    if (openHour >= 0 && openHour <= 24 && closeHour >= 0 && closeHour <= 24) {
      hours.openHour = openHour;
      hours.closeHour = closeHour;
    }
  }
  const closedM = joined.match(/(?:tutup|libur)\s+(?:hari\s+)?(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu)/i)
    || joined.match(/(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu)\s+(?:tutup|libur)/i);
  if (closedM) {
    hours.closedDay = closedM[1].toLowerCase();
    hours.closedDayIndex = DAYS_ID.indexOf(hours.closedDay);
  }
  const rows = [];
  for (const line of lines) {
    const timeM = line.match(/(\d{1,2}[.:]\d{2}\s*(?:-|–|s\/d|sampai)\s*\d{1,2}[.:]\d{2}|\d{1,2}\s*-\s*\d{1,2})/);
    const dayM = line.match(new RegExp(`(${DAYS_ID.join('|')})`, 'i'));
    if (dayM && timeM) {
      // Hari = teks sebelum rentang jam, tanpa label ("Jam buka: Senin-Sabtu ..." -> "Senin-Sabtu").
      const dayPart = clean(line.slice(0, timeM.index).replace(/^[^:：]+[:：]\s*/, '').replace(/[,;]+$/, ''));
      rows.push({ day: dayPart || dayM[1], time: timeM[1] });
    }
  }
  const jamBuka = labelValue(labeled, 'jam buka', 'jam operasional', 'operasional', 'jam');
  if (rows.length > 0) hours.rows = rows;
  else if (jamBuka) hours.rows = [{ day: 'Sesuai jam buka', time: jamBuka }];
  if (Object.keys(hours).length > 0) {
    brief.hours = hours;
    if (hours.openHour === undefined && hours.closeHour === undefined) ambiguousFields.add('hours'); // jam disebut tapi tanpa rentang jam yang bisa dipakai
  }

  // ---- direction.feeling (gaya/nuansa) ----
  let feeling = labelValue(labeled, 'gaya', 'nuansa', 'suasana', 'tema');
  const styleHits = STYLE_KEYWORDS.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(joined));
  if (!feeling && styleHits.length > 0) feeling = styleHits.join(', ');
  else if (feeling && styleHits.length > 0) {
    const extra = styleHits.filter((w) => !feeling.toLowerCase().includes(w));
    if (extra.length > 0) feeling = `${feeling} (${extra.join(', ')})`;
  }
  if (feeling) brief.direction = { feeling };

  // ---- audience ----
  let audience = labelValue(labeled, 'target pasar', 'target pelanggan', 'target audiens', 'target', 'pelanggan');
  if (!audience) {
    const m = joined.match(/untuk\s+(anak muda|pelajar|mahasiswa|pekerja|kantoran|keluarga|pria|wanita|remaja|dewasa|semua kalangan|wisatawan)[^\n,.]{0,60}/i);
    if (m) audience = clean(m[0]);
  }
  if (audience) brief.audience = audience;

  // ---- assets ----
  const assets = {};
  // Jumlah foto = semua "N foto" + "N screenshot" dijumlahkan (temuan proof
  // run Pilot 1: "1 foto hero dan 3 screenshot" dibaca 1, harusnya 4).
  const photoCounts = [...joined.matchAll(/(\d+)\s*(?:foto|screenshot)/gi)];
  if (photoCounts.length > 0) assets.photos = photoCounts.reduce((n, m) => n + parseInt(m[1], 10), 0);
  if (/belum ada foto|tidak ada foto|foto belum/i.test(joined)) assets.photosAvailable = false;
  else if (/foto\s+(ada|tersedia|punya|sudah ada)/i.test(joined) || photoCounts.length > 0) assets.photosAvailable = true;
  if (/logo\s+(ada|tersedia|punya|sudah ada)/i.test(joined)) assets.logoAvailable = true;
  else if (/belum ada logo|tidak ada logo/i.test(joined)) assets.logoAvailable = false;
  if (Object.keys(assets).length > 0) brief.assets = assets;

  // ---- references ----
  const references = [];
  for (const m of joined.matchAll(/https?:\/\/[^\s,)]+/gi)) {
    references.push({ kind: 'url', value: m[0] });
  }
  const refLabel = labelValue(labeled, 'referensi', 'contoh website', 'contoh web', 'contoh situs');
  if (refLabel && /tidak ada|belum ada/i.test(refLabel)) {
    explicitNone.add('references');
  } else if (refLabel && !references.some((r) => r.value === refLabel)) {
    references.push({ kind: 'named', value: refLabel });
  }
  for (const m of joined.matchAll(/seperti\s+([A-Z][A-Za-z0-9 .&'-]{2,40})/g)) {
    const v = clean(m[1]);
    if (!references.some((r) => r.value === v)) references.push({ kind: 'brand', value: v });
  }
  if (references.length > 0) brief.references = references;

  // ---- direction lanjutan (Q10, Q11, Q18, Q20) ----
  const primaryAction = labelValue(labeled, 'aksi utama', 'tujuan website', 'tujuan situs', 'yang harus dilakukan pengunjung');
  if (primaryAction) ensureDirection().primaryAction = primaryAction;
  const thesis = labelValue(labeled, 'yang membedakan', 'keunggulan', 'pembeda', 'kenapa beda');
  if (thesis) ensureDirection().thesis = thesis;
  const colorNotes = labelValue(labeled, 'warna');
  if (colorNotes) ensureDirection().colorNotes = colorNotes;
  const mustNotDo = labelValue(labeled, 'yang tidak diinginkan', 'tidak boleh', 'dilarang');
  if (mustNotDo) ensureDirection().mustNotDo = mustNotDo;
  else {
    const j = joined.match(/jangan\s+([^\n]{10,120})/i);
    if (j) ensureDirection().mustNotDo = clean(j[0]);
  }

  // ---- bukti (Q14, Q15, Q16) — hanya yang nyata disebut klien ----
  const testiLabel = labelValue(labeled, 'testimoni');
  if (testiLabel) {
    if (/tidak ada|belum ada/i.test(testiLabel)) {
      ensureEvidence().testimonials = [];
      explicitNone.add('evidence.testimonials');
    } else {
      ensureEvidence().testimonials = testiLabel.split(/;\s*/).map(clean).filter(Boolean);
    }
  }
  const statsLabel = labelValue(labeled, 'angka', 'statistik', 'jumlah pelanggan', 'tahun berdiri', 'rating');
  if (statsLabel) {
    if (/tidak ada|belum ada/i.test(statsLabel)) { ensureEvidence().stats = null; explicitNone.add('evidence.stats'); }
    else ensureEvidence().stats = statsLabel;
  }
  const portfolioLabel = labelValue(labeled, 'portofolio', 'contoh kerja', 'hasil kerja');
  if (portfolioLabel) ensureEvidence().portfolio = portfolioLabel;

  // ---- promo (Q13), budget & deadline (Q30, Q31) ----
  const promo = labelValue(labeled, 'paket', 'promo', 'diskon');
  if (promo) brief.promoNote = promo;
  const budgetLabel = labelValue(labeled, 'budget', 'anggaran');
  if (budgetLabel) {
    const b = parsePriceIdr(budgetLabel);
    if (b !== null) ensureConstraints().budget = b;
  }
  const deadline = labelValue(labeled, 'deadline', 'target selesai', 'kapan jadi', 'harus selesai');
  if (deadline) ensureConstraints().deadline = deadline;

  // ---- FAQ (Q26): pasangan "Q: ... / A: ..." atau "Tanya: ... / Jawab: ..." ----
  const faq = [];
  for (let i = 0; i < lines.length; i++) {
    const qm = lines[i].match(/^(?:Q|tanya|pertanyaan)\s*[:：]\s*(.+\?)\s*$/i);
    if (qm && i + 1 < lines.length) {
      const am = lines[i + 1].match(/^(?:A|jawab|jawaban)\s*[:：]\s*(.+)$/i);
      if (am) { faq.push({ q: clean(qm[1]), a: clean(am[1]) }); i++; }
    }
  }
  if (faq.length > 0) brief.content = { ...(brief.content ?? {}), faq };

  // ---- copy siap? (Q29) ----
  if (/copy\s+(sudah\s+)?siap|teks\s+sudah\s+(siap|ada)/i.test(joined)) {
    brief.assets = { ...(brief.assets ?? {}), copyReady: true };
  } else if (/copy\s+belum|belum\s+(siap|ada)\s+copy|teks\s+belum/i.test(joined)) {
    brief.assets = { ...(brief.assets ?? {}), copyReady: false };
  }

  // ---- features (sinyal untuk stack-resolve) ----
  // Negasi dihitung: "Tidak, tanpa animasi 3D" / "tidak bisa booking" = TIDAK minta fitur itu.
  const negated = (re) => new RegExp(`(tidak|tanpa|tidak ada|jangan)\\b[^.\\n]{0,40}(?:${re.source})`, 'i').test(joined);
  // Negasi SESUDAH kata kunci — jawaban "Q<n>: tidak" pada baris label
  // ("Apakah website perlu peta...?: tidak"): kata kunci disebut di label,
  // "tidak"-nya datang belakangan. Tanpa ini, "tidak" dibaca sebagai "ya"
  // (temuan proof run Pilot 1, Fase 21: needsMap=true padahal Q23 "tidak").
  const deniedAfter = (re) => new RegExp(`(?:${re.source})[^\\n]{0,120}:\\s*(tidak|nggak|bukan|tidak ada)\\b`, 'i').test(joined);
  features.booking = /(booking|reservasi|pesan tempat|pesan jadwal|bisa booking|bisa reservasi)/i.test(joined)
    && !negated(/booking|reservasi/) && !deniedAfter(/booking|reservasi/);
  if (/(booking|reservasi)/i.test(joined)) featureMentions.add('features.booking');
  features.wants3d = /\b3d\b|three\.?js|webgl|animasi 3d/i.test(joined) && !negated(/\b3d\b|three\.?js|webgl/) && !deniedAfter(/\b3d\b|three\.?js|webgl|animasi 3d/);
  if (/\b3d\b|three\.?js|webgl|animasi 3d/i.test(joined)) featureMentions.add('features.wants3d');
  features.wantsPin = /\bpin\b|scrollytelling|scrub/i.test(joined);
  if (/\bpin\b|scrollytelling|scrub/i.test(joined)) featureMentions.add('features.wantsPin');
  features.pinVetoed = /tanpa pin|tidak boleh ditahan pin|jangan (di-)?pin/i.test(joined);
  features.wantsMarquee = /marquee|teks berjalan/i.test(joined) && !deniedAfter(/marquee|teks berjalan/);
  if (/marquee|teks berjalan/i.test(joined)) featureMentions.add('features.wantsMarquee');
  features.galleryNeeded = /galeri/i.test(joined) && !/tanpa galeri|tidak (perlu|butuh|ada) galeri/i.test(joined) && !deniedAfter(/galeri/i);
  if (/galeri/i.test(joined)) featureMentions.add('features.galleryNeeded');
  features.needsMap = /peta|google maps|\bmaps\b/i.test(joined) && !/tanpa peta|tidak (perlu|butuh) peta/i.test(joined) && !deniedAfter(/peta|google maps|\bmaps\b/i);
  if (/peta|google maps|\bmaps\b/i.test(joined)) featureMentions.add('features.needsMap');
  // Section yang artinya "hal itu ADA dan ditampilkan" ikut negasi jawaban
  // ("Q14: tidak ada" -> tanpa section testimoni). Section struktural
  // (harga, faq, tentang, cara-kerja, kontak) tetap dari kata kunci saja:
  // disebut dalam pertanyaan pun berarti section itu dibutuhkan.
  const NEGATED_SECTIONS = new Set(['testimoni', 'galeri', 'lokasi', 'booking', 'form']);
  for (const [re, id] of SECTION_KEYWORDS) {
    if (!re.test(joined)) continue;
    if (NEGATED_SECTIONS.has(id) && (negated(re) || deniedAfter(re))) continue;
    features.sections.push(id);
  }
  features.sections = [...new Set(features.sections)];
  brief.features = features;

  // ---- missing + klarifikasi (jangan dikarang) ----
  const checks = [
    ['business.name', !brief.business?.name, 'Siapa nama usaha/bisnisnya (tulis persis seperti yang mau tampil di halaman)?'],
    ['business.kind', !brief.business?.kind, 'Usaha ini bergerak di bidang apa (mis. barbershop, kedai kopi, bengkel sepeda)?'],
    ['business.city', !brief.business?.city, 'Di kota mana usaha ini berada?'],
    ['business.address', !brief.business?.address, 'Apa alamat lengkapnya (jalan + nomor / patokan)?'],
    ['contact.whatsapp', !brief.contact?.whatsapp, 'Nomor WhatsApp mana yang boleh ditampilkan untuk pemesanan/konsultasi?'],
    ['contact.email', !brief.contact?.email && !explicitNone.has('contact.email'), 'Apakah ada alamat email yang boleh ditampilkan? (jawab "tidak ada" bila memang tidak ada)'],
    ['contact.instagram', !brief.contact?.instagram && !explicitNone.has('contact.instagram'), 'Apakah ada akun Instagram yang boleh ditampilkan? (jawab "tidak ada" bila memang tidak ada)'],
    ['services', services.length === 0, 'Apa saja layanan/produknya, dan berapa harganya masing-masing?'],
    ['services.priceIdr', services.length > 0 && priced.length === 0, 'Berapa harga tiap layanan/produk (dalam rupiah)?'],
    ['hours', !brief.hours, 'Jam berapa buka dan tutup, dan hari apa tutup (bila ada)?'],
    ['direction.feeling', !brief.direction?.feeling, 'Gaya/nuansa apa yang diminta (mis. minimalis, hangat, mewah, cerah)?'],
    ['audience', !brief.audience, 'Siapa target pelanggannya (mis. anak muda, pekerja kantoran, keluarga)?'],
    ['assets.photos', !brief.assets?.photos && brief.assets?.photosAvailable !== false, 'Apakah ada foto usaha/produk yang tersedia, dan berapa jumlahnya? (jawab "belum ada" bila belum ada)'],
    ['references', references.length === 0 && !explicitNone.has('references'), 'Apakah ada website contoh/referensi yang disukai klien? (jawab "tidak ada" bila memang tidak ada)'],
  ];
  for (const [field, isMissing, q] of checks) {
    if (isMissing && !missing.includes(field)) missing.push(field);
    if (isMissing) clarifications.push({ field, question: q });
  }

  brief.missing = missing;
  brief.clarifications = clarifications;

  // ---- laporan langkah parse: tiap pertanyaan baku -> terjawab / ambigu / belum terjawab ----
  // Jawaban "tidak" / "tidak ada" yang eksplisit TERCATAT sebagai terjawab
  // (explicitNone), bukan missing. Nilai dari sinyal lemah = ambigu.
  brief.interview = {
    questions: questions.map((q) => {
      const field = q.briefField;
      let status;
      let value;
      if (explicitNone.has(field)) {
        status = 'answered';
        value = null;
      } else if (field.startsWith('features.') && !featureMentions.has(field)) {
        status = 'unanswered';
      } else if (field === 'assets.logoAvailable' && !/logo/i.test(joined)) {
        status = 'unanswered';
      } else if (field === 'assets.copyReady' && !/copy|teks sudah/i.test(joined)) {
        status = 'unanswered';
      } else if (ambiguousFields.has(field)) {
        status = 'ambiguous';
        value = getPath(brief, field);
      } else if (isPresent(getPath(brief, field))) {
        status = 'answered';
        value = getPath(brief, field);
      } else {
        status = 'unanswered';
      }
      return { id: q.id, section: q.section, question: q.question, briefField: field, required: q.required, status, ...(value !== undefined ? { value } : {}) };
    }),
  };
  brief.interview.answered = brief.interview.questions.filter((q) => q.status === 'answered').length;
  brief.interview.ambiguous = brief.interview.questions.filter((q) => q.status === 'ambiguous').map((q) => q.id);
  brief.interview.unanswered = brief.interview.questions.filter((q) => q.status === 'unanswered').map((q) => q.id);

  brief._meta = {
    parser: 'parse-interview v1 (rule-based, deterministik — tanpa AI eksternal)',
    source,
    sourceFormat,
    questionsVersion: '1.0.0',
    note: 'DRAFT. Field di `missing` belum ada di teks wawancara dan TIDAK dikarang. Jawab `clarifications` dulu sebelum draft ini dipakai sebagai brief-v1. Lihat `interview`: tiap pertanyaan baku Q1-Q32 berstatus answered/ambiguous/unanswered.',
  };
  return brief;
}

// ------------------------------------------------------------------ CLI ----
function main(argv) {
  const args = argv.slice(2);
  const inPath = args.find((a) => !a.startsWith('--'));
  const outIdx = args.indexOf('--out');
  const outPath = outIdx >= 0 ? args[outIdx + 1] : null;
  if (!inPath) {
    console.error('Pakai: node scripts/parse-interview.mjs <wawancara.txt> [--out brief.json]');
    process.exitCode = 2;
    return;
  }
  const text = readFileSync(inPath, 'utf8');
  const brief = parseInterview(text, { source: path.basename(inPath) });
  const json = `${JSON.stringify(brief, null, 2)}\n`;
  if (outPath) {
    writeFileSync(outPath, json);
    console.log(`draft brief ditulis: ${outPath}`);
  } else {
    process.stdout.write(json);
  }
  console.log(`terekstrak: ${brief.business?.name ? `nama=${brief.business.name}` : 'tanpa nama'}; missing ${brief.missing.length} field (${brief.missing.join(', ') || 'tidak ada'}).`);
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv);
