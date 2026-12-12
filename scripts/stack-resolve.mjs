#!/usr/bin/env node
/**
 * stack-resolve.mjs — ADES Fase 21 Pekerja A.
 *
 * Menjalankan TABEL KEPUTUSAN (data/stack-decisions.json, dari audit
 * registry Fase 20) atas sebuah brief JSON dan menghasilkan stack
 * manifest stack.json:
 *   { core: [...selalu nyala...],
 *     modules: [{ repo, on, reason, rule }],
 *     off: [{ repo, reason }] }   // 28 repo audit yang TIDAK dipakai
 *
 * Deterministik: brief yang sama + tabel yang sama = manifest yang
 * sama. Tidak ada tanggal/waktu, tidak ada random, tidak ada I/O
 * selain membaca brief + tabel. Field brief yang tidak ada = kondisi
 * tidak terpenuhi (modul mati), bukan ditebak.
 *
 * Pemakaian:
 *   node scripts/stack-resolve.mjs <brief.json> [--out stack.json]
 *     [--decisions data/stack-decisions.json]
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_DECISIONS_PATH = path.join(REPO_ROOT, 'data', 'stack-decisions.json');

// ---------------------------------------------------------------- fitur ---
// Setiap fitur diturunkan dari field brief (+ brief.features, sinyal dari
// scripts/parse-interview.mjs). Lihat data/stack-decisions.json:featureFields.

function directionText(brief) {
  const d = brief?.direction ?? {};
  return ['signatureElement', 'feeling', 'thesis', 'hardestConstraint', 'loadBearingIdea']
    .map((k) => (typeof d[k] === 'string' ? d[k] : ''))
    .join('\n');
}

function ctaText(brief) {
  const c = brief?.content ?? {};
  const d = brief?.direction ?? {};
  return [c.primaryCtaLabel, c.heroSub, d.primaryAction]
    .filter((x) => typeof x === 'string')
    .join('\n');
}

export function deriveFeatures(brief) {
  const b = brief && typeof brief === 'object' ? brief : {};
  const f = b.features && typeof b.features === 'object' ? b.features : {};
  const content = b.content && typeof b.content === 'object' ? b.content : {};
  const services = Array.isArray(b.services) ? b.services : [];
  const imagery = Array.isArray(b.imagery) ? b.imagery : [];
  const references = Array.isArray(b.references) ? b.references : [];
  const dirText = directionText(b);

  const has3d = f.wants3d === true || /\b3d\b|three\.?js|webgl/i.test(dirText);
  const hasMotion = has3d || /animasi|reveal|\bgerak\b/i.test(dirText);
  const hasFaq = Array.isArray(content.faq) && content.faq.length > 0;
  const hasForm = f.booking === true
    || /pesan|booking|reservasi|daftar|hubungi/i.test(ctaText(b));
  const hasGallery = imagery.length >= 2 || typeof content.galleryIntro === 'string';
  const wantsPin = f.wantsPin === true || /\bpin\b|scrub|scrollytelling/i.test(dirText);
  const pinVetoed = f.pinVetoed === true
    || /tanpa pin|tidak boleh ditahan pin|jangan (di-)?pin/i.test(dirText);

  return {
    has3d,
    hasBrandReferences: references.some((r) => r && r.kind === 'brand'),
    hasFaq,
    hasForm,
    hasGallery,
    hasInteractive: hasFaq || hasForm || hasGallery,
    hasMarquee: Array.isArray(b.marquee) && b.marquee.length > 0,
    hasMotion,
    hasPalette: Array.isArray(b.palette?.tokens) && b.palette.tokens.length >= 2,
    hasPricing: services.some((s) => s && typeof s.priceIdr === 'number'),
    hasProofImagery: imagery.some((i) => i && i.role === 'proof'),
    hasReferences: references.length > 0,
    hasServices: services.length > 0,
    hasSteps: Array.isArray(content.steps) && content.steps.length > 0,
    isLongPage: Object.keys(content.headlines ?? {}).length + services.length >= 5,
    isMetaBuild: b.business?.name === 'ADES',
    pinVetoed,
    sourceIsPdf: b._meta?.sourceFormat === 'pdf' || b.intake?.sourceFormat === 'pdf',
    wantsPin,
  };
}

// ------------------------------------------------------------- kondisi -----
// DSL kondisi: {type:'always'} | {field, op:'isTrue'} |
// {all:[...]} | {any:[...]} | {not:{...}}. Operator yang tidak dikenal
// = kondisi GAGAL (modul mati) — gagal tertutup, bukan ditebak nyala.

export function evalCondition(cond, features) {
  if (!cond || typeof cond !== 'object') return false;
  if (cond.type === 'always') return true;
  if (Array.isArray(cond.all)) return cond.all.every((c) => evalCondition(c, features));
  if (Array.isArray(cond.any)) return cond.any.some((c) => evalCondition(c, features));
  if (cond.not && typeof cond.not === 'object') return !evalCondition(cond.not, features);
  if (typeof cond.field === 'string' && cond.op === 'isTrue') return features[cond.field] === true;
  return false;
}

export function conditionToRule(cond) {
  if (!cond || typeof cond !== 'object') return 'no-condition';
  if (cond.type === 'always') return 'always';
  return JSON.stringify(cond);
}

// -------------------------------------------------------------- resolve ----
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
}

export function loadDecisions(decisionsPath = DEFAULT_DECISIONS_PATH) {
  const raw = readFileSync(decisionsPath, 'utf8');
  const table = JSON.parse(raw);
  if (!Array.isArray(table.core) || !Array.isArray(table.decisions) || !Array.isArray(table.excluded)) {
    throw new Error(`Tabel keputusan tidak valid (butuh core/decisions/excluded array): ${decisionsPath}`);
  }
  return table;
}

export function resolveStack(brief, table) {
  const features = deriveFeatures(brief);
  const core = table.core.map((row) => ({
    module: row.module,
    repo: row.repo,
    category: row.category,
    reason: row.reason,
    rule: 'always',
  }));
  const modules = table.decisions.map((row) => {
    const on = evalCondition(row.condition, features);
    return {
      module: row.module,
      repo: row.repo,
      category: row.category,
      status: row.status,
      on,
      reason: row.reason,
      rule: conditionToRule(row.condition),
    };
  });
  const off = (table.excluded ?? []).map((row) => ({ module: row.module, reason: row.reason }));
  const onCount = core.length + modules.filter((m) => m.on).length;
  return {
    generatedBy: 'scripts/stack-resolve.mjs (Fase 21)',
    decisionsVersion: table.version ?? 'unknown',
    briefFingerprint: fnv1a(canonical(brief ?? {})),
    features,
    core: core.map((c) => c.module),
    coreDetail: core,
    modules,
    off,
    counts: {
      core: core.length,
      modulesOn: modules.filter((m) => m.on).length,
      modulesOff: modules.filter((m) => !m.on).length,
      excluded: off.length,
      totalOn: onCount,
    },
  };
}

// ------------------------------------------------------------------ CLI ----
function main(argv) {
  const args = argv.slice(2);
  const briefPath = args.find((a) => !a.startsWith('--'));
  const outIdx = args.indexOf('--out');
  const outPath = outIdx >= 0 ? args[outIdx + 1] : null;
  const decIdx = args.indexOf('--decisions');
  const decPath = decIdx >= 0 ? args[decIdx + 1] : DEFAULT_DECISIONS_PATH;
  if (!briefPath) {
    console.error('Pakai: node scripts/stack-resolve.mjs <brief.json> [--out stack.json] [--decisions data/stack-decisions.json]');
    process.exitCode = 2;
    return;
  }
  const brief = JSON.parse(readFileSync(briefPath, 'utf8'));
  const table = loadDecisions(decPath);
  const manifest = resolveStack(brief, table);
  const json = `${JSON.stringify(manifest, null, 2)}\n`;
  if (outPath) {
    writeFileSync(outPath, json);
    console.log(`stack manifest ditulis: ${outPath}`);
  } else {
    process.stdout.write(json);
  }
  const { counts } = manifest;
  console.log(`core ${counts.core} nyala; modul kondisional ${counts.modulesOn} nyala / ${counts.modulesOff} mati; ${counts.excluded} repo audit TIDAK dipakai; total nyala ${counts.totalOn}.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv);
