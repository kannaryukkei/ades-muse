// site-kind.mjs — Kalibrasi gate per jenis situs (13 Des 2026).
//
// Keputusan user 13 Des 2026 ~09:23: gate dikalibrasi PER JENIS SITUS,
// bukan dilonggarkan demi lolos. Dua jenis:
//   - `landing`     — halaman presentasi tanpa form/booking/transaksi.
//                     Gate lama berlaku penuh (anggaran 450 kata, section
//                     maks 1320px, dst).
//   - `functional`  — situs yang MELAKUKAN sesuatu: form, booking,
//                     transaksi, harga + FAQ yang harus tampil lengkap.
//                     Kalibrasi di bawah berlaku HANYA untuk jenis ini.
//
// Aturan main:
//   - Kontrak HARUS mendeklarasikan `siteKind` (top-level, 'landing' |
//     'functional'). Tanpa deklarasi, gate lama (landing) yang berlaku —
//     bukan silent pass.
//   - Setiap angka kalibrasi punya alasan + sumber yang tercatat di
//     docs/qa/site-kind-calibration.md dan diuji di test/site-kind.test.mjs.
//   - Angka yang TIDAK punya alasan/sumber tercatat = pelonggaran —
//     jangan tambahkan di sini.
//
// Satu sumber kebenaran: checker (qa-hallmark, qa-taste-pregate,
// qa-ux-rules), compiler (compile.mjs), validator (validate-contract.mjs)
// dan brief-to-contract.mjs semuanya membaca modul ini — jangan duplikasi
// angka-angka ini di tempat lain.

export const SITE_KINDS = ['landing', 'functional'];

/** Jenis situs dari kontrak; tanpa deklarasi yang sah = 'landing' (gate lama). */
export function siteKindOf(contract) {
  return contract?.siteKind === 'functional' ? 'functional' : 'landing';
}

// ---------------------------------------------------------------------------
// F11 — anggaran kata (qa-hallmark.mjs)
// ---------------------------------------------------------------------------
// Landing: 450 kata terlihat (tak berubah — ambang hallmark/sloplint).
// Fungsional: 450 + tunjangan per UNIT FUNGSIONAL yang dihitung dari
// STRUKTUR halaman (jumlah layanan, pasangan FAQ, langkah form, ada/tidak
// footer) — bukan dari jumlah kata hasil render. Anggaran tidak boleh
// tumbuh hanya karena copy-nya panjang; satu unit yang digelembungkan
// copy-nya tetap dibatasi oleh tunjangan per-unitnya (dan oleh
// text.maxWordsPerSection per section di compiler).
//   - per layanan 20 kata: nama (~3) + deskripsi singkat (~12) + harga (~2)
//     + ruang. Baris harga adalah data yang HARUS tampil, bukan prosa.
//   - per pasangan FAQ 30 kata: pertanyaan (~6) + jawaban singkat (~15-20).
//     Jawaban atas keberatan nyata tidak bisa dipotong jadi slogan.
//   - per langkah form 30 kata: label (~2) + opsi (~12) + hint (~10).
//     Label dan opsi adalah chrome UI yang dibaca saat mengisi, bukan prosa.
//   - footer 60 kata (flat, bila <footer> ada): provenance wajib
//     ("Contoh — ilustrasi, bukan klien nyata"), kredit foto, dan kontak
//     yang diulang — ketiganya diwajibkan aturan ADES sendiri, jadi tidak
//     adil membebankannya ke anggaran prosa.
export const WORD_BUDGET = {
  base: 450,
  perService: 20,
  perFaq: 30,
  perFormStep: 30,
  footerDisclosure: 60,
};

/** Hitung unit fungsional dari HTML statis + kontrak. */
export function countFunctionalUnits(site) {
  const html = String(site?.html ?? '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ');
  const classCount = (cls) => (html.match(new RegExp(`class="[^"]*\\b${cls}\\b`, 'g')) ?? []).length;
  const services = classCount('ledger-row') + classCount('svc-name');
  const faqPairs = (html.match(/<details\b/gi) ?? []).length;
  const formSteps = Array.isArray(site?.contract?.form?.steps)
    ? site.contract.form.steps.length
    : (html.match(/<fieldset\b/gi) ?? []).length;
  const hasFooter = /<footer[\s>]/.test(html);
  return { services, faqPairs, formSteps, hasFooter };
}

/** Anggaran kata total + rincian tunjangan untuk satu situs. */
export function wordBudget(site) {
  const kind = siteKindOf(site?.contract);
  const units = countFunctionalUnits(site);
  const allowances = [];
  if (kind === 'functional') {
    if (units.services > 0) allowances.push({ key: 'services', label: 'layanan (baris harga)', count: units.services, per: WORD_BUDGET.perService, words: units.services * WORD_BUDGET.perService });
    if (units.faqPairs > 0) allowances.push({ key: 'faq', label: 'pasangan FAQ', count: units.faqPairs, per: WORD_BUDGET.perFaq, words: units.faqPairs * WORD_BUDGET.perFaq });
    if (units.formSteps > 0) allowances.push({ key: 'formSteps', label: 'langkah form', count: units.formSteps, per: WORD_BUDGET.perFormStep, words: units.formSteps * WORD_BUDGET.perFormStep });
    if (units.hasFooter) allowances.push({ key: 'footer', label: 'provenance + kredit footer', count: 1, per: WORD_BUDGET.footerDisclosure, words: WORD_BUDGET.footerDisclosure });
  }
  const extra = allowances.reduce((n, a) => n + a.words, 0);
  return { kind, base: WORD_BUDGET.base, allowances, total: WORD_BUDGET.base + extra, units };
}

// ---------------------------------------------------------------------------
// T02 — batas tinggi section di 1440 (qa-taste-pregate.mjs)
// ---------------------------------------------------------------------------
// Landing: maks 1320px (tak berubah), band warn 708–1320px.
// Fungsional: section yang MEMUAT <form> boleh sampai 1800px = 2 viewport
// @900px. Alasan: satu <form> adalah satu unit interaksi — memecahnya jadi
// dua section memutus urutan tab, <form> itu sendiri, dan ringkasan live
// yang menemani pengisian. Batasnya tetap ada: form 3 layar (>1800px)
// tetap FAIL — kalibrasi ini bukan izin membuat form sepanjang apa pun.
export const SECTION_MAX_PX = 1320;
export const SECTION_WARN_PX = 708;
export const FORM_SECTION_MAX_PX = 1800;

// ---------------------------------------------------------------------------
// F11w — kata per jendela 900px di 1440 (qa-hallmark.mjs, rendered)
// ---------------------------------------------------------------------------
// Ambang TETAP 80 kata/jendela untuk KEDUA jenis situs. Yang berubah adalah
// APA yang dihitung: hanya kata PROSA. Data terstruktur — isi <form>,
// baris harga (.ledger-row/.svc), ringkasan booking (.summary), tabel jam
// (.timetable/table) — adalah data yang DICARI (lookup), bukan dibaca
// linear dari atas ke bawah; beban bacanya bukan beban prosa satu layar.
// Alternatif yang DITOLAK: menaikkan ambang fungsional jadi 120 — angka
// itu akan mengizinkan prosa padat juga, padahal yang padat hanyalah chrome.
// Prose window cap 80 tetap menggigit: hero Pangkas Kalimas saja 62 kata.
export const WORDS_PER_WINDOW = 80;
export const PROSE_EXCLUDE_SELECTOR = 'form, .ledger-row, .svc, .summary, .timetable, table';

// ---------------------------------------------------------------------------
// X16 — ukuran font minimal di 390px (qa-ux-rules.mjs)
// ---------------------------------------------------------------------------
// Lantai prosa TETAP 16px untuk kedua jenis situs. Yang berubah adalah
// CAKUPAN ukur: X16 lama mengukur semua <p>/<li>, termasuk teks META
// (hint form, label meter, catatan, kredit) yang oleh standar desain
// memang ditulis lebih kecil:
//   - Material Design (m1.material.io/components/text-fields.html):
//     helper text Roboto 12sp, label 16sp — helper BOLEH 12sp.
//   - Material 3 type scale: bodySmall/labelSmall 12sp adalah lantai
//     minimum teks yang masih terbaca.
//   - iOS Safari auto-zoom (aturan yang dikutip X16 sendiri) hanya
//     berlaku untuk input/select/textarea <16px — BUKAN untuk <p>/<li>.
//     Karena itu X16 kini JUGA mengukur input/select/textarea (≥16px,
//     tanpa kecuali) — itulah yang benar-benar memicu zoom di iPhone.
//     Cakupan input: hanya kontrol yang membuka keyboard/picker (text,
//     email, tel, date, time, number, select, textarea, ...); radio/
//     checkbox/hidden/submit tidak menampilkan teks dan tidak memicu zoom
//     (Chromium memberi mereka default UA 13.3333px — mengukurnya adalah
//     mengukur stylesheet browser, bukan situs).
// Teks meta yang dikecualikan harus tetap ≥12px (lantai absolut) —
// di bawah 12px FAIL apa pun perannya.
// Daftar kelas meta bersifat TERTUTUP (allowlist): kelas di luar daftar
// ini yang <16px tetap FAIL sebagai prosa.
export const X16_PROSE_MIN_PX = 16;
export const X16_META_MIN_PX = 12;
export const X16_META_CLASSES = ['hint', 'demo-note', 'meter-label', 'handles', 'credits'];

// ---------------------------------------------------------------------------
// M14 — layout shift font (qa-motion.mjs; dukungan di compile.mjs)
// ---------------------------------------------------------------------------
// Tidak ada angka yang dikalibrasi: M14 tetap menuntut size-adjust +
// preload. Yang diperbaiki adalah COMPILER: kontrak yang mendeklarasikan
// `type.fonts` (self-hosted woff2) kini benar-benar meng-emit @font-face
// dengan src url() + font-display:swap + <link rel="preload">, dan M14
// kini juga FAIL bila webfont dideklarasikan tapi tidak ada @font-face
// dengan src url() — itulah akar M14 di Pangkas Kalimas (Manrope
// dideklarasikan di type.families tapi file-nya tidak pernah dimuat).
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Compiler — batas kata per section (compile.mjs)
// ---------------------------------------------------------------------------
// text.maxWordsPerSection (160) tetap berlaku per section. Untuk situs
// fungsional, section form mendapat batas efektif 160 + 30 kata per
// langkah form (angka 30 yang sama dengan tunjangan F11 — satu aturan,
// satu angka), karena label + opsi + hint form memang tinggal di section
// itu dan tidak bisa dipindah tanpa memecah form.
export function sectionWordCap(contract, section) {
  const base = contract?.text?.maxWordsPerSection;
  if (typeof base !== 'number') return null;
  if (siteKindOf(contract) !== 'functional') return base;
  const isForm = section?.layoutPattern === 'form'
    || (typeof section?.name === 'string' && /booking|form/i.test(section.name) && Array.isArray(contract?.form?.steps));
  if (!isForm) return base;
  const steps = Array.isArray(contract?.form?.steps) ? contract.form.steps.length : 0;
  return base + WORD_BUDGET.perFormStep * steps;
}
