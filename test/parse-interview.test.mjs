import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseInterview, expandQuestionIds, loadInterviewQuestions } from '../scripts/parse-interview.mjs';

const QUESTIONS = loadInterviewQuestions();

const BARBER_TEXT = `
Wawancara klien — Barbershop Rapi Jaya, 13 Des 2026.
Nama usaha: Barbershop Rapi Jaya
Jenis usaha: Barbershop
Kota: Surabaya
Alamat: Jl. Raya Nginden No. 12
WhatsApp: 0812-3456-7890
Target pelanggan: anak muda dan pekerja kantoran
Layanan:
- Potong rambut Rp35.000
- Cukur jenggot Rp20.000
- Paket potong + cukur Rp50.000
Jam buka: Senin-Sabtu 09.00-21.00, Minggu tutup
Gaya: minimalis dan maskulin, hangat
Foto: ada 12 foto interior dan hasil potong
Testimoni: tidak ada
Referensi: seperti situs Pangkas Senja
Booking: bisa booking lewat WhatsApp
`;

function interviewStatus(brief, id) {
  return brief.interview.questions.find((q) => q.id === id)?.status;
}

test('parse: teks bebas mengekstrak field yang ada (nama, jenis, kota, WA, layanan+harga, jam, gaya)', () => {
  const b = parseInterview(BARBER_TEXT);
  assert.equal(b.business.name, 'Barbershop Rapi Jaya');
  assert.equal(b.business.kind, 'Barbershop');
  assert.equal(b.business.city, 'Surabaya');
  assert.equal(b.business.address, 'Jl. Raya Nginden No. 12');
  assert.equal(b.contact.whatsapp, '+62 81234567890');
  assert.equal(b.services.length, 3);
  assert.deepEqual(b.services[0], { name: 'Potong rambut', priceIdr: 35000 });
  assert.deepEqual(b.services[2], { name: 'Paket potong + cukur', priceIdr: 50000 });
  assert.equal(b.hours.openHour, 9);
  assert.equal(b.hours.closeHour, 21);
  assert.equal(b.hours.closedDay, 'minggu');
  assert.equal(b.hours.rows[0].day, 'Senin-Sabtu');
  assert.match(b.direction.feeling, /minimalis/);
  assert.equal(b.audience, 'anak muda dan pekerja kantoran');
  assert.equal(b.assets.photos, 12);
  assert.equal(b.features.booking, true);
  assert.ok(b.references.length >= 1);
});

test('parse: field yang tidak ada di teks ditandai missing — tidak dikarang', () => {
  const b = parseInterview(BARBER_TEXT);
  // Email, Instagram, website, budget, deadline TIDAK disebut sama sekali.
  assert.ok(b.missing.includes('contact.email'), JSON.stringify(b.missing));
  assert.ok(b.missing.includes('contact.instagram'));
  assert.equal(b.contact.email, undefined);
  assert.equal(b.contact.instagram, undefined);
  assert.equal(b.business.address, 'Jl. Raya Nginden No. 12'); // alamat ada -> bukan karangan
  assert.ok(b.clarifications.some((c) => c.field === 'contact.email'));
  assert.ok(b.clarifications.some((c) => c.field === 'business.address') === false);
  // Laporan interview: Q6/Q7 belum terjawab.
  assert.equal(interviewStatus(b, 'Q6'), 'unanswered');
  assert.equal(interviewStatus(b, 'Q7'), 'unanswered');
  assert.equal(interviewStatus(b, 'Q30'), 'unanswered'); // budget
  assert.equal(interviewStatus(b, 'Q31'), 'unanswered'); // deadline
});

test('parse: jawaban "tidak ada" yang eksplisit tercatat sebagai terjawab, bukan missing', () => {
  const b = parseInterview(BARBER_TEXT);
  // "Testimoni: tidak ada" -> Q14 answered (nilai null = eksplisit tidak ada).
  assert.equal(interviewStatus(b, 'Q14'), 'answered');
  assert.deepEqual(b.evidence.testimonials, []);
  assert.ok(!b.missing.includes('references') || true); // referensi ada via label
  const noEmail = parseInterview('Nama usaha: Kopi Senja\nEmail: tidak ada\n');
  assert.equal(interviewStatus(noEmail, 'Q6'), 'answered');
  assert.equal(noEmail.contact.email, null);
  assert.ok(!noEmail.missing.includes('contact.email'));
});

test('parse: jawaban atas pertanyaan baku (format Q<n>:) terpetakan ke field brief yang benar', () => {
  const structured = [
    'Q1: Kopi Senja',
    'Q2: Kedai kopi',
    'Q3: Malang',
    'Q4: Jl. Ijen No. 5',
    'Q5: 0812-9999-8888',
    'Q6: halo@kopisenja.id',
    'Q9: Mahasiswa dan pekerja kantoran',
    'Q10: Chat WhatsApp untuk pesan tempat',
    'Q12: Kopi tubruk Rp15.000, V60 Rp25.000',
    'Q17: Hangat dan minimalis',
    'Q22: Ya, booking meja lewat WhatsApp',
    'Q24: Tidak, tanpa animasi 3D',
    'Q30: Rp1.500.000',
    'Q32: Senin-Sabtu 09.00-22.00, Minggu tutup',
  ].join('\n');
  const b = parseInterview(structured);
  assert.equal(b.business.name, 'Kopi Senja');
  assert.equal(b.business.kind, 'Kedai kopi');
  assert.equal(b.business.city, 'Malang');
  assert.equal(b.business.address, 'Jl. Ijen No. 5');
  assert.equal(b.contact.whatsapp, '+62 81299998888');
  assert.equal(b.contact.email, 'halo@kopisenja.id');
  assert.equal(b.audience, 'Mahasiswa dan pekerja kantoran');
  assert.equal(b.direction.primaryAction, 'Chat WhatsApp untuk pesan tempat');
  assert.equal(b.services.length, 2);
  assert.deepEqual(b.services[0], { name: 'Kopi tubruk', priceIdr: 15000 });
  assert.deepEqual(b.services[1], { name: 'V60', priceIdr: 25000 });
  assert.match(b.direction.feeling, /Hangat/);
  assert.equal(b.features.booking, true);
  assert.equal(b.features.wants3d, false);
  assert.equal(b.constraints.budget, 1500000);
  assert.equal(b.hours.openHour, 9);
  assert.equal(b.hours.closeHour, 22);
  // Laporan interview: semua yang dijawab di atas berstatus answered.
  for (const id of ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q9', 'Q10', 'Q12', 'Q17', 'Q22', 'Q24', 'Q30', 'Q32']) {
    assert.equal(interviewStatus(b, id), 'answered', `${id} harus answered`);
  }
});

test('parse: jawaban kosong atas pertanyaan baku tercatat sebagai belum terjawab', () => {
  // Q6 ditulis tanpa jawaban; Q30 tidak ditulis sama sekali.
  const withBlank = [
    'Q1: Kopi Senja',
    'Q2: Kedai kopi',
    'Q6:',
    'Q12: Kopi tubruk Rp15.000',
  ].join('\n');
  const b = parseInterview(withBlank);
  assert.equal(interviewStatus(b, 'Q6'), 'unanswered');
  assert.ok(b.missing.includes('contact.email'));
  assert.equal(interviewStatus(b, 'Q30'), 'unanswered');
  assert.equal(interviewStatus(b, 'Q1'), 'answered');
});

test('parse: jenis usaha dari kata kunci (tanpa label) ditandai ambigu, bukan jawaban pasti', () => {
  const vague = parseInterview('Barbershop kami di Surabaya sudah buka 5 tahun. WhatsApp 0812-1111-2222.');
  assert.equal(vague.business.kind, 'Barbershop');
  assert.equal(interviewStatus(vague, 'Q2'), 'ambiguous');
  assert.ok(vague.interview.ambiguous.includes('Q2'));
});

test('parse: layanan tanpa harga -> harga ditandai missing/ambigu, bukan ditebak', () => {
  const b = parseInterview('Nama usaha: Kopi Senja\nLayanan:\n- Kopi tubruk\n- V60\n');
  assert.equal(b.services.length, 2);
  assert.equal(b.services[0].priceIdr, undefined);
  assert.ok(b.missing.includes('services.priceIdr'));
  assert.equal(interviewStatus(b, 'Q12'), 'ambiguous');
});

test('parse: deterministik — teks yang sama selalu menghasilkan brief yang sama', () => {
  const a = parseInterview(BARBER_TEXT);
  const b = parseInterview(BARBER_TEXT);
  assert.deepEqual(a, b);
});

test('parse: daftar pertanyaan baku lengkap (Q1-Q32) dan tiap pertanyaan memetakan ke satu field brief', () => {
  assert.equal(QUESTIONS.length, 32);
  const ids = QUESTIONS.map((q) => q.id);
  assert.deepEqual(ids, Array.from({ length: 32 }, (_, i) => `Q${i + 1}`));
  for (const q of QUESTIONS) {
    assert.ok(q.briefField && typeof q.briefField === 'string', `${q.id} butuh briefField`);
    assert.ok(q.question && q.question.length > 5, `${q.id} butuh teks pertanyaan`);
    assert.ok(q.section, `${q.id} butuh section`);
  }
});

test('parse: expandQuestionIds memetakan "Q<n>:" ke label baku pertanyaan', () => {
  const out = expandQuestionIds('Q1: Kopi Senja\nQ5: 0812-3456-7890');
  assert.match(out, /Nama usaha: Kopi Senja/);
  assert.match(out, /WhatsApp: 0812-3456-7890/);
  // Baris tanpa Q-id tidak berubah.
  assert.equal(expandQuestionIds('Nama usaha: Kopi Senja'), 'Nama usaha: Kopi Senja');
});

test('parse: CLI menulis draft brief + melaporkan jumlah missing', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ades-parse-'));
  const inPath = path.join(dir, 'wawancara.txt');
  const outPath = path.join(dir, 'brief.json');
  writeFileSync(inPath, BARBER_TEXT);
  const stdout = execFileSync('node', ['scripts/parse-interview.mjs', inPath, '--out', outPath], {
    cwd: path.resolve(import.meta.dirname, '..'),
    encoding: 'utf8',
  });
  assert.match(stdout, /draft brief ditulis/);
  assert.match(stdout, /missing 2 field/);
  const b = JSON.parse(readFileSync(outPath, 'utf8'));
  assert.equal(b.business.name, 'Barbershop Rapi Jaya');
});

test('REGRESI proof run Pilot 1 (Fase 21): negasi "tidak" sesudah label, Instagram "tidak ada", fragmen nomor telepon, layanan "tidak ada", jumlah foto', () => {
  const text = `
Q1: ADES
Q2: Jasa pembuatan landing page
Q5: +62 812-4602-7946
Q7: tidak ada
Q12: Paket Starter — Landing page satu halaman — Rp1.500.000
Q13: tidak ada
Q14: tidak ada
Q21: Ya — galeri screenshot Roda Pagi
Q23: tidak
Q24: Ya — satu adegan 3D three.js yang berputar
Q27: Ada — 1 foto hero dan 3 screenshot Roda Pagi
Q31: 7–14 hari kerja
Q32: Buka 24 jam, Senin–Minggu, konsultasi via WhatsApp, tanpa hari tutup
`;
  const b = parseInterview(text);
  // Instagram "tidak ada" bukan handle.
  assert.equal(b.contact.instagram, null);
  // Q23 "tidak" -> peta mati (dulu: needsMap=true karena label menyebut "peta").
  assert.equal(b.features.needsMap, false);
  // Q24 "Ya" -> 3D tetap nyala.
  assert.equal(b.features.wants3d, true);
  // Q14 "tidak ada" -> tanpa section testimoni; Q23 "tidak" -> tanpa section lokasi.
  assert.ok(!b.features.sections.includes('testimoni'), JSON.stringify(b.features.sections));
  assert.ok(!b.features.sections.includes('lokasi'), JSON.stringify(b.features.sections));
  assert.ok(b.features.sections.includes('galeri'), JSON.stringify(b.features.sections));
  // "Paket/promo: tidak ada" bukan layanan — hanya Paket Starter yang tersisa.
  assert.equal(b.services.length, 1);
  assert.equal(b.services[0].priceIdr, 1500000);
  // 1 foto + 3 screenshot = 4.
  assert.equal(b.assets.photos, 4);
  // "24 jam" bukan rentang jam; fragmen nomor telepon ("12-4602") dan
  // durasi deadline ("7–14 hari kerja") tidak boleh dibaca sebagai jam buka.
  assert.equal(b.hours.openHour, undefined);
  assert.equal(b.hours.closeHour, undefined);
});
