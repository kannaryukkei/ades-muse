#!/usr/bin/env node
/**
 * qa-slop-id.mjs — ADES Fase 19 (resume lapis Test): detektor slop Bahasa Indonesia.
 *
 * Port arsitektur cc-polymath (rand/cc-polymath, MIT — arsitektur skor
 * berbobot + ambang 20/30/50; BUKAN impor mentah pola Inggris, yang
 * terbukti false negative 0/100 atas copy Indonesia v9, Fase 15):
 * tiap kategori punya bobot per kemunculan; skor total menentukan vonis.
 * Daftar frasa di bawah adalah frasa INDONESIA, disusun dari pola
 * unslop (signs.md) + pola AI-tell berbahasa Indonesia yang umum di
 * copy pemasaran generik. Bukan terjemahan mentah daftar Inggris.
 *
 * Ambang (mengikuti cc-polymath 20/30/50):
 *   skor < 20  → pass   (bukan slop)
 *   20–29      → warn   (mencurigakan, perlu mata manusia)
 *   >= 30      → fail   (kemungkinan besar slop)
 *
 * Catatan kejujuran: detektor berbasis daftar frasa TIDAK bisa membedakan
 * konteks — frasa seperti "terpercaya" atau "selain itu" sah dipakai pada
 * tempatnya. Karena itu satu frasa tidak pernah fail sendirian: vonis
 * fail butuh skor >= 30 (akumulasi). Daftar ini dievaluasi terhadap copy
 * v13 (harus pass) + fixture sloppy (harus fail); lihat test/slop-id.test.mjs.
 *
 * Usage: node scripts/qa-slop-id.mjs <site-dir>
 *   Writes <site>/qa/slop-id.json. Exit 0 pass/warn, 1 fail.
 */
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSite, visibleText, wordCount, check, countByStatus, writeReport } from './qa-review-shared.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');

// ---------------------------------------------------------------------------
// Daftar frasa Indonesia per kategori (bobot per kemunculan).
// ---------------------------------------------------------------------------
const CATEGORIES = [
  {
    id: 'ID-high-risk',
    name: 'Frasa pembuka/penutup generik AI',
    weight: 10,
    phrases: [
      'di era digital ini',
      'di era modern ini',
      'dalam dunia yang terus berkembang',
      'di dunia yang serba cepat',
      'seiring berkembangnya teknologi',
      'dalam lanskap digital',
      'penting untuk dicatat',
      'perlu dicatat bahwa',
      'perlu diingat bahwa',
      'tidak dapat dipungkiri',
      'tidak bisa dipungkiri',
      'dalam kesimpulannya',
      'sebagai kesimpulan',
      'pada akhirnya',
    ],
  },
  {
    id: 'ID-buzzword',
    name: 'Kata hype / klaim tanpa bukti',
    weight: 5,
    phrases: [
      'revolusioner',
      'terobosan',
      'solusi terbaik',
      'kualitas terbaik',
      'pengalaman tak terlupakan',
      'pengalaman yang tak terlupakan',
      'luar biasa',
      'sempurna',
      'mutakhir',
      'terdepan',
      'kelas dunia',
      'satu-satunya',
      'dijamin',
      'terjamin',
    ],
  },
  {
    id: 'ID-meta',
    name: 'Meta-commentary (bicara soal halaman itu sendiri)',
    weight: 8,
    phrases: [
      'dalam artikel ini',
      'pada halaman ini',
      'di halaman ini',
      'artikel ini akan',
      'kami akan membahas',
      'pada artikel ini',
      'dalam panduan ini',
    ],
  },
  {
    id: 'ID-hedge',
    name: 'Hedge / pelembut berlebihan',
    weight: 3,
    phrases: [
      'mungkin saja',
      'barangkali',
      'kira-kira',
      'agak',
      'cukup',
      'sebenarnya',
    ],
  },
  {
    id: 'ID-transition',
    name: 'Transisi berlebihan',
    weight: 2,
    phrases: [
      'selain itu',
      'di sisi lain',
      'lebih lanjut',
      'selanjutnya',
      'sementara itu',
      'di samping itu',
      'dengan demikian',
      'oleh karena itu',
      'sebagai tambahan',
    ],
  },
];

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function scoreText(text) {
  const lower = ` ${text.toLowerCase().replace(/\s+/g, ' ')} `;
  const perCategory = [];
  let total = 0;
  for (const cat of CATEGORIES) {
    const hits = [];
    for (const phrase of cat.phrases) {
      const re = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'g');
      const count = (lower.match(re) ?? []).length;
      if (count) hits.push({ phrase, count, points: count * cat.weight });
    }
    const points = hits.reduce((s, h) => s + h.points, 0);
    total += points;
    perCategory.push({ id: cat.id, name: cat.name, weight: cat.weight, points, hits });
  }
  // Em-dash: >2 per 100 kata = penanda slop (unslop U3 / impeccable IMP-10).
  const words = wordCount(text);
  const dashes = (text.match(/—/g) ?? []).length;
  const dashRate = words ? (dashes / words) * 100 : 0;
  const dashPoints = dashRate > 2 ? Math.round((dashRate - 2) * 2) : 0;
  total += dashPoints;
  return { score: total, words, dashes, dashRate: +dashRate.toFixed(2), dashPoints, perCategory };
}

export function verdictFor(score) {
  if (score >= 30) return 'fail';
  if (score >= 20) return 'warn';
  return 'pass';
}

function main() {
  const siteDir = process.argv[2];
  if (!siteDir) {
    console.error('Usage: node scripts/qa-slop-id.mjs <site-dir>');
    process.exit(1);
  }
  const site = loadSite(resolve(siteDir));
  const text = visibleText(site.html);
  const result = scoreText(text);
  const verdict = verdictFor(result.score);
  const checks = [];
  for (const cat of result.perCategory) {
    checks.push(check(cat.id, cat.name, cat.points === 0 ? 'pass' : 'warn',
      cat.points === 0 ? 'tidak ada temuan' : `${cat.points} poin dari ${cat.hits.map((h) => `"${h.phrase}" ×${h.count}`).join(', ')} — informatif, vonis di ID-score`));
  }
  checks.push(check('ID-emdash', 'Em-dash <= 2 per 100 kata', result.dashRate <= 2 ? 'pass' : 'warn',
    `${result.dashes} em-dash atas ${result.words} kata (${result.dashRate}/100 kata)`));
  checks.push(check('ID-score', `Skor slop Indonesia < 20 (ambang 20/30/50 cc-polymath)`, verdict,
    `skor ${result.score} atas ${result.words} kata — ${verdict === 'pass' ? 'bukan slop' : verdict === 'warn' ? 'mencurigakan' : 'kemungkinan besar slop'}`));
  const counts = countByStatus(checks);
  const report = {
    tool: 'qa-slop-id.mjs',
    status: verdict === 'pass' ? 'PASS' : verdict === 'warn' ? 'WARN' : 'FAIL',
    counts,
    score: result.score,
    words: result.words,
    thresholds: { warn: 20, fail: 30 },
    categories: result.perCategory,
    checks,
    generatedAt: new Date().toISOString(),
  };
  writeReport(siteDir, 'slop-id.json', report);
  console.log(`SLOP-ID ${report.status} — skor ${result.score} (ambang warn 20 / fail 30) atas ${result.words} kata`);
  for (const c of checks.filter((x) => x.status !== 'pass')) console.log(`  ${c.status}  ${c.id} — ${c.detail}`);
  process.exit(verdict === 'fail' ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
