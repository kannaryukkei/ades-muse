#!/usr/bin/env node
/**
 * qa-direction-completeness.mjs — ADES Fase 25 (Pekerja C): gate kelengkapan direction.
 *
 * Menilai apakah satu direction record (scripts/direction.mjs) membawa
 * bukti yang cukup untuk men-drive bentuk distinct — sebelum direction
 * itu sampai ke tangan operator di design gate (tahap 6) atau ke build.
 *
 * Aturan ambang (definisi formal: docs/qa/direction-schema.md; bentuk:
 * schemas/direction-v1.schema.json; implementasi:
 * evaluateDirectionCompleteness di scripts/direction.mjs):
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
 * - axisCoverage yang tercatat harus cocok statusnya dengan yang dihitung
 *   ulang dari derivation (coverage basi/tidak cocok = FAIL).
 *
 * Skor = jumlah dari 8 sumbu yang sourced atau fallback-corpus
 * (Kalimas: 5 — komposisi, grid, ritme, tipografi, imagery sourced;
 * anatomi, motion, densitas gap).
 *
 * Usage: node scripts/qa-direction-completeness.mjs <direction.json> [--out <report.json>]
 *   Exit 0 PASS, 1 FAIL, 2 usage error.
 *   Laporan JSON: {tool, pass, score, axes, gaps, defaults, catalogOptIn,
 *   failures, catalogExemptions, direction, generatedAt}.
 *   Tanpa --out, laporan JSON dicetak ke stdout (setelah ringkasan).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { evaluateDirectionCompleteness } from './direction.mjs';

function usage() {
  return `Usage: node scripts/qa-direction-completeness.mjs <direction.json> [--out <report.json>]
  Exit 0 PASS · 1 FAIL · 2 usage error.
  Menilai axisCoverage satu direction record terhadap ambang gate Fase 25.`;
}

function main(argv) {
  const args = argv.slice(2);
  const positional = [];
  let out = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--out') out = args[++i];
    else if (a === '--help' || a === '-h') {
      console.log(usage());
      process.exit(0);
    } else if (a.startsWith('--')) {
      console.error(`qa-direction-completeness: argumen tidak dikenal: ${a}\n${usage()}`);
      process.exit(2);
    } else positional.push(a);
  }
  if (positional.length !== 1) {
    console.error(usage());
    process.exit(2);
  }
  const directionPath = resolve(positional[0]);
  let direction = null;
  let readError = null;
  try {
    direction = JSON.parse(readFileSync(directionPath, 'utf8'));
  } catch (e) {
    readError = e.message;
  }
  const result = readError
    ? {
        pass: false, score: 0, axes: {}, gaps: [], defaults: [],
        catalogOptIn: false, failures: [`direction tidak bisa dibaca sebagai JSON: ${readError}`],
        catalogExemptions: [], computedFrom: 'none',
      }
    : evaluateDirectionCompleteness(direction);
  const report = {
    tool: 'qa-direction-completeness.mjs',
    direction: directionPath,
    pass: result.pass,
    score: result.score,
    axes: result.axes,
    gaps: result.gaps,
    defaults: result.defaults,
    catalogOptIn: result.catalogOptIn,
    failures: result.failures,
    catalogExemptions: result.catalogExemptions,
    computedFrom: result.computedFrom,
    generatedAt: new Date().toISOString(),
  };
  const verdict = report.pass ? 'PASS' : 'FAIL';
  console.log(`DIRECTION-COMPLETENESS ${verdict} — skor ${report.score}/8 sumbu sourced/fallback-corpus (gap: ${report.gaps.join(', ') || 'tidak ada'}; default-flagged: ${report.defaults.join(', ') || 'tidak ada'}${report.catalogOptIn ? '; katalog opt-in' : ''})`);
  for (const f of report.failures) console.log(`  FAIL  ${f}`);
  if (report.catalogExemptions.length > 0) {
    console.log(`  CATATAN  sumbu inti default-flagged dari katalog (dilaporkan, tidak menggagalkan): ${report.catalogExemptions.join(', ')}`);
  }
  if (out) {
    writeFileSync(resolve(out), `${JSON.stringify(report, null, 2)}\n`);
    console.log(`  Laporan: ${resolve(out)}`);
  } else {
    console.log(JSON.stringify(report, null, 2));
  }
  process.exit(report.pass ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv);
