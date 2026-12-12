#!/usr/bin/env node
/**
 * skill-rules.mjs — ADES-Muse Fase 19, lapis skill.
 *
 * Loader + validator untuk aturan skill yang diterjemahkan ke JSON:
 *   data/skill-rules/<slug>.json   (aturan per repo pemenang / LAYAK MASUK)
 *   skills/manifest.json           (asal upstream, lisensi, atribusi)
 *
 * Node stdlib saja. Tidak ada dependensi, tidak ada network.
 *
 * Aturan (lihat data/skill-rules/*.json):
 *   { id, source: { repo, rule }, checkKind, appliesTo, check,
 *     checker, mapsTo, machineVerdict }
 *   checkKind: 'static' | 'regex' | 'render' | 'manual'.
 *   machineVerdict: true hanya bila checker yang bernama benar-benar
 *     mengeluarkan vonis mesin (pass/fail/warn) atas aturan itu.
 *     Aturan yang checker-nya hanya mencatat record MANUAL (mis. CP06,
 *     M01, SC06/SC07, U7/U8/U9) punya machineVerdict false dan TIDAK
 *     dihitung executable, walau checker-nya ada.
 *
 * Executable (definisi jujur Fase 19):
 *   checkKind in (static, regex, render) AND machineVerdict === true.
 * Aturan 'manual', aturan tanpa checker, dan aturan yang checker-nya
 * hanya mencatat manual TIDAK executable.
 *
 * Usage (library):
 *   import { loadSkillRules, isExecutable } from './skill-rules.mjs';
 *   const { rules, bySlug, manifest, errors } = loadSkillRules(repoRoot);
 *
 * Usage (CLI): node scripts/skill-rules.mjs [--root <repo-root>]
 *   Memvalidasi semua file dan mencetak ringkasan. Exit 0 bila tidak
 *   ada error validasi, 1 bila ada.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CHECK_KINDS = ['static', 'regex', 'render', 'manual'];

/** True bila aturan ini punya vonis mesin (bukan sekadar record manual). */
export function isExecutable(rule) {
  return ['static', 'regex', 'render'].includes(rule?.checkKind) && rule?.machineVerdict === true;
}

/** Validasi satu dokumen aturan (satu slug). Kembalikan array error (string). */
export function validateRulesDoc(doc, slug) {
  const errors = [];
  if (!doc || typeof doc !== 'object') return [`${slug}: dokumen bukan objek`];
  if (doc.slug !== slug) errors.push(`${slug}: doc.slug '${doc.slug}' tidak cocok dengan nama file`);
  if (!doc.repo || typeof doc.repo !== 'string') errors.push(`${slug}: repo kosong`);
  if (!doc.upstreamCommit || typeof doc.upstreamCommit !== 'string') errors.push(`${slug}: upstreamCommit kosong`);
  if (!doc.license || typeof doc.license !== 'string') errors.push(`${slug}: license kosong`);
  if (!Array.isArray(doc.rules) || doc.rules.length === 0) {
    errors.push(`${slug}: rules kosong atau bukan array`);
    return errors;
  }
  const seen = new Set();
  for (const r of doc.rules) {
    const where = `${slug}:${r?.id ?? '?'}`;
    if (!r || typeof r !== 'object') { errors.push(`${where}: aturan bukan objek`); continue; }
    if (!r.id || typeof r.id !== 'string') { errors.push(`${where}: id kosong`); continue; }
    if (seen.has(r.id)) errors.push(`${where}: id duplikat di file yang sama`);
    seen.add(r.id);
    if (!r.source || typeof r.source.repo !== 'string' || !r.source.repo) errors.push(`${where}: source.repo kosong`);
    if (!r.source || typeof r.source.rule !== 'string' || !r.source.rule) errors.push(`${where}: source.rule kosong`);
    if (!CHECK_KINDS.includes(r.checkKind)) errors.push(`${where}: checkKind '${r.checkKind}' tidak valid`);
    if (!r.appliesTo || typeof r.appliesTo !== 'string') errors.push(`${where}: appliesTo kosong`);
    if (!r.check || typeof r.check !== 'string') errors.push(`${where}: check kosong`);
    if (r.checker !== null && typeof r.checker !== 'string') errors.push(`${where}: checker harus string atau null`);
    if (r.mapsTo !== null && r.mapsTo !== undefined && typeof r.mapsTo !== 'string') errors.push(`${where}: mapsTo harus string atau null`);
    if (typeof r.machineVerdict !== 'boolean') errors.push(`${where}: machineVerdict harus boolean`);
    if (r.checkKind === 'manual' && r.machineVerdict) errors.push(`${where}: manual tapi machineVerdict true`);
    if (r.checker === null && r.machineVerdict) errors.push(`${where}: checker null tapi machineVerdict true`);
  }
  return errors;
}

/** Validasi manifest. Kembalikan array error (string). */
export function validateManifest(manifest, repoRoot) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') return ['manifest bukan objek'];
  if (!Array.isArray(manifest.skills) || manifest.skills.length === 0) {
    return ['manifest.skills kosong atau bukan array'];
  }
  const seen = new Set();
  for (const s of manifest.skills) {
    const where = `manifest:${s?.slug ?? '?'}`;
    if (!s.slug || typeof s.slug !== 'string') { errors.push(`${where}: slug kosong`); continue; }
    if (seen.has(s.slug)) errors.push(`${where}: slug duplikat`);
    seen.add(s.slug);
    if (!s.upstream || typeof s.upstream.repo !== 'string' || !s.upstream.repo) errors.push(`${where}: upstream.repo kosong`);
    if (!s.upstream || typeof s.upstream.url !== 'string' || !/^https:\/\//.test(s.upstream.url)) errors.push(`${where}: upstream.url bukan https`);
    if (!s.upstream || typeof s.upstream.commit !== 'string' || !/^[0-9a-f]{40}$/.test(s.upstream.commit)) errors.push(`${where}: upstream.commit bukan sha1 40-hex`);
    if (!s.license || typeof s.license.id !== 'string' || !s.license.id) errors.push(`${where}: license.id kosong`);
    if (!s.license || typeof s.license.holder !== 'string' || !s.license.holder) errors.push(`${where}: license.holder kosong`);
    if (!Array.isArray(s.files) || s.files.length === 0) { errors.push(`${where}: files kosong`); continue; }
    for (const f of s.files) {
      if (!f.path || typeof f.path !== 'string') { errors.push(`${where}: file tanpa path`); continue; }
      const full = join(repoRoot, f.path);
      if (!existsSync(full)) errors.push(`${where}: file tidak ada di repo: ${f.path}`);
      if (typeof f.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(f.sha256)) errors.push(`${where}: ${f.path} sha256 bukan sha256 hex`);
      if (typeof f.lines !== 'number' || f.lines < 0) errors.push(`${where}: ${f.path} lines bukan angka`);
      if (!f.why || typeof f.why !== 'string') errors.push(`${where}: ${f.path} tanpa alasan (why)`);
    }
    if (!s.rulesFile || typeof s.rulesFile !== 'string') errors.push(`${where}: rulesFile kosong`);
  }
  return errors;
}

/**
 * Muat semua aturan skill + manifest dari repoRoot.
 * Kembalikan { rules, byId, bySlug, manifest, errors }.
 * errors: array string; kosong bila semua valid. rules TIDAK pernah
 * kosong sebagian karena error — file yang gagal parse dilewati dan
 * error-nya dicatat, supaya pemanggil bisa gagal dengan jelas.
 */
export function loadSkillRules(repoRoot) {
  const root = resolve(repoRoot);
  const rulesDir = join(root, 'data', 'skill-rules');
  const errors = [];
  const rules = [];
  const byId = new Map();
  const bySlug = new Map();

  let manifest = null;
  const manifestPath = join(root, 'skills', 'manifest.json');
  if (!existsSync(manifestPath)) {
    errors.push('skills/manifest.json tidak ditemukan');
  } else {
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch (e) {
      errors.push(`skills/manifest.json gagal parse: ${e.message}`);
    }
  }
  if (manifest) errors.push(...validateManifest(manifest, root));

  if (!existsSync(rulesDir)) {
    errors.push('data/skill-rules/ tidak ditemukan');
    return { rules, byId, bySlug, manifest, errors };
  }
  const files = readdirSync(rulesDir).filter((f) => f.endsWith('.json')).sort();
  for (const file of files) {
    const slug = file.slice(0, -'.json'.length);
    let doc;
    try {
      doc = JSON.parse(readFileSync(join(rulesDir, file), 'utf8'));
    } catch (e) {
      errors.push(`${slug}: gagal parse JSON: ${e.message}`);
      continue;
    }
    errors.push(...validateRulesDoc(doc, slug));
    bySlug.set(slug, doc);
    for (const r of doc.rules ?? []) {
      if (!r?.id) continue;
      if (byId.has(r.id)) {
        errors.push(`${slug}:${r.id}: id duplikat antar file (sudah ada)`);
        continue;
      }
      byId.set(r.id, { ...r, slug });
      rules.push({ ...r, slug });
    }
  }
  return { rules, byId, bySlug, manifest, errors };
}

/** Ringkasan hitung: total / executable / manual per slug. */
export function summarize(rules) {
  const perSlug = {};
  let total = 0, executable = 0;
  for (const r of rules) {
    total++;
    const exec = isExecutable(r);
    if (exec) executable++;
    const s = perSlug[r.slug] ?? { total: 0, executable: 0, manual: 0 };
    s.total++;
    if (exec) s.executable++; else s.manual++;
    perSlug[r.slug] = s;
  }
  return { total, executable, manual: total - executable, perSlug };
}

// --- CLI -------------------------------------------------------------------
const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const argv = process.argv.slice(2);
  let root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const ri = argv.indexOf('--root');
  if (ri >= 0 && argv[ri + 1]) root = argv[ri + 1];
  const { rules, errors } = loadSkillRules(root);
  const s = summarize(rules);
  console.log(`skill-rules: ${s.total} aturan dari ${Object.keys(s.perSlug).length} slug — ${s.executable} executable, ${s.manual} manual/tanpa-vonnis-mesin`);
  for (const [slug, v] of Object.entries(s.perSlug).sort()) {
    console.log(`  ${slug}: ${v.total} aturan, ${v.executable} executable, ${v.manual} manual`);
  }
  if (errors.length) {
    console.log(`\nERROR VALIDASI (${errors.length}):`);
    for (const e of errors) console.log(`  - ${e}`);
    process.exit(1);
  }
  console.log('validasi OK');
}
