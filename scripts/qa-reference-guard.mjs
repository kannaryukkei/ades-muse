#!/usr/bin/env node
/**
 * qa-reference-guard.mjs — ADES Fase 22: trade-dress guard (ADVISORY).
 *
 * Membandingkan token hasil build (palet + keluarga display dari kontrak)
 * dengan token brand di data/reference-learnings/brands.json. Peringatan
 * bila ≥2 penanda distintif cocok persis dengan SATU brand (di luar putih
 * #FFFFFF dan hitam murni) — tanda output terlalu mirip identitas brand itu.
 *
 * Sifat: ADVISORY (exit 0 walau ada peringatan). Alasannya jujur:
 * - Hex adalah token brand "as is" tanpa garansi — cocok persis bisa
 *   kebetulan (palet netral, warna umum).
 * - Radius CTA tidak diperiksa di sini: radius hidup di CSS hasil compile,
 *   bukan di token kontrak. Batas ini dicatat, bukan disembunyikan.
 * Putusan akhir di tangan operator (veto), bukan mesin.
 *
 * Usage:
 *   node scripts/qa-reference-guard.mjs <site-dir|contract.json>
 *     [--brands data/reference-learnings/brands.json]
 *     [--out <qa-dir>]
 *   Menulis <out>/reference-guard.json { warnings: [...] }.
 *   Exit 0 selalu (advisory); exit 1 hanya bila input tidak bisa dibaca.
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tradeDressGuard } from './reference-learnings.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function main(argv) {
  const args = argv.slice(2);
  const positional = [];
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--brands') opts.brands = args[++i];
    else if (a === '--out') opts.out = args[++i];
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/qa-reference-guard.mjs <site-dir|contract.json> [--brands <file>] [--out <qa-dir>]');
      process.exit(0);
    } else if (a.startsWith('--')) {
      console.error(`unknown flag ${a}`);
      process.exit(2);
    } else positional.push(a);
  }
  if (positional.length !== 1) {
    console.error('Usage: node scripts/qa-reference-guard.mjs <site-dir|contract.json>');
    process.exit(2);
  }
  const target = resolve(positional[0]);
  let contractPath = target;
  if (existsSync(target) && !target.endsWith('.json')) {
    contractPath = join(target, 'visual-contract.json');
    if (!existsSync(contractPath)) contractPath = join(target, 'contract', 'visual-contract.json');
  }
  if (!existsSync(contractPath)) {
    console.error(`kontrak tidak ditemukan: ${contractPath}`);
    process.exit(1);
  }
  const brandsPath = resolve(opts.brands ?? join(REPO, 'data', 'reference-learnings', 'brands.json'));
  if (!existsSync(brandsPath)) {
    console.error(`brands.json tidak ditemukan: ${brandsPath} — jalankan merge Fase 22 dulu`);
    process.exit(1);
  }
  const contract = loadJson(contractPath);
  const brandsData = loadJson(brandsPath);
  const tokens = contract.palette?.tokens ?? [];
  const displayFamily = contract.type?.families?.[0] ?? null;
  const warnings = tradeDressGuard({ tokens, displayFamily, brandsData });
  const outDir = resolve(opts.out ?? join(dirname(contractPath), 'qa'));
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'reference-guard.json');
  writeFileSync(outPath, `${JSON.stringify({ version: 1, advisory: true, tokensChecked: tokens.length, displayFamily, warnings }, null, 2)}\n`);
  if (warnings.length === 0) {
    console.log(`REFERENCE-GUARD: 0 peringatan (token dicek: ${tokens.length}, display: ${displayFamily ?? '-'}) -> ${outPath}`);
  } else {
    for (const w of warnings) {
      console.log(`REFERENCE-GUARD WARN: ${w.brand} — ${w.note}`);
    }
    console.log(`REFERENCE-GUARD: ${warnings.length} peringatan (advisory, exit 0) -> ${outPath}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv);
}
