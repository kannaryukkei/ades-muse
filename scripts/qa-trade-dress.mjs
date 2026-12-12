#!/usr/bin/env node
/**
 * qa-trade-dress.mjs — ADES Fase 23 (K15: Studi Referensi & Cek Fidelity).
 *
 * Guard trade-dress sebagai ATURAN + CHECKER (bukan sekadar dokumen)
 * untuk pemakaian craft-anything di ADES. Aturan yang ditegakkan:
 *
 *   (a) Study hanya untuk referensi yang dimiliki/diizinkan — sumber +
 *       izin TERCATAT dalam manifest (run: <site>/qa/reference-sources.json,
 *       registry bersama: data/reference-sources.json). Referensi yang
 *       dipakai tanpa sumber+izin tercatat -> FAIL eksplisit.
 *       Bila run ini TIDAK mendeklarasikan referensi apa pun ->
 *       NOT_APPLICABLE (dicatat eksplisit, bukan silent pass).
 *   (b) Yang diambil hanya keputusan (token, ritme, struktur), bukan
 *       identitas visual — checker menolak output yang menyalin
 *       identitas visual referensi: aset/logo/teks yang didaftar
 *       sebagai terlarang di manifest (forbiddenAssets/forbiddenText)
 *       tidak boleh muncul di hasil build; plus trade-dress guard
 *       Fase 22 (token vs brands.json) sebagai peringatan advisory.
 *   (c) Clean-room default dipertahankan — Deep mode DILARANG untuk
 *       referensi pihak ketiga (field deepMode di manifest, atau
 *       jejak --deep pada pemanggilan craft-anything di run).
 *   (d) Jangan pakai rebuild terhadap situs kompetitor — pemanggilan
 *       `craft-anything-cli rebuild` di run -> FAIL.
 *   (e) Builder craft-anything DILARANG — sama dengan (d): tidak ada
 *       pemanggilan rebuild/builder yang lolos checker ini.
 *   (f) MCP craft-anything DILARANG EKSPLISIT — pemanggilan
 *       `craft-anything-cli mcp` atau flag --automation-read-root /
 *       --automation-write-root di run -> FAIL; entri craft-anything
 *       di data/tools.json juga dicek: command-nya tidak boleh
 *       menyebut mcp/rebuild.
 *
 * BATAS YANG JUJUR (dicatat, bukan disembunyikan):
 * - Checker ini hanya melihat apa yang ada di direktori run + wiring
 *   repo yang diceknya. Ia TIDAK bisa melihat riwayat shell operator,
 *   konfigurasi agen di luar repo, atau penyalinan yang diparafrase
 *   ulang (teks ditulis ulang dengan kata berbeda, warna digeser 1
 *   angka hex). Penyalinan semacam itu tetap tanggung jawab operator.
 * - Cek token vs brand (Fase 22) bersifat advisory: hex yang cocok
 *   persis bisa kebetulan; putusan akhir di tangan operator (veto).
 *
 * Exit codes: 0 PASS · 1 FAIL · 0 NOT_APPLICABLE (status tercatat
 * di laporan; qa-review.mjs membedakannya dari PASS).
 *
 * Usage: node scripts/qa-trade-dress.mjs <site-dir> [--out <qa-dir>]
 *   Menulis <out>/trade-dress.json.
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tradeDressGuard } from './reference-learnings.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

/** Pola pemanggilan terlarang di dalam file run (nama pola saja yang dicatat, bukan teks cocokannya). */
export const FORBIDDEN_PATTERNS = [
  { name: 'mcp-invocation', re: /craft-anything-cli\s+mcp\b/ },
  { name: 'rebuild-invocation', re: /craft-anything-cli\s+rebuild\b/ },
  { name: 'deep-mode', re: /craft-anything[^\n]*--deep\b/ },
  { name: 'mcp-root-scoping', re: /--automation-(read|write)-root\b/ },
];

const BINARY_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.ico', '.woff', '.woff2', '.ttf', '.otf', '.mp3', '.mp4', '.webm', '.pdf', '.zip', '.gz', '.tar']);
const MAX_SCAN_BYTES = 1024 * 1024;

function loadJsonIfExists(path) {
  if (!existsSync(path)) return { found: false, data: null };
  try {
    return { found: true, data: JSON.parse(readFileSync(path, 'utf8')) };
  } catch (err) {
    return { found: true, data: null, error: err.message };
  }
}

function walkTextFiles(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = join(dir, e);
    let st;
    try {
      st = statSync(p);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      if (e === 'node_modules' || e === '.git') continue;
      walkTextFiles(p, out);
    } else if (st.isFile() && st.size <= MAX_SCAN_BYTES) {
      out.push(p);
    }
  }
  return out;
}

/**
 * Jalankan guard atas satu run (site dir). Mengembalikan hasil +
 * menulis laporan bila outDir diberikan. Tidak pernah throw untuk
 * input yang hilang — itu hasil (NOT_APPLICABLE/FAIL), bukan crash.
 */
export function checkTradeDress(siteDir, { repoRoot = REPO, outDir = null } = {}) {
  const site = resolve(siteDir);
  const violations = [];
  const warnings = [];
  const runManifestPath = join(site, 'qa', 'reference-sources.json');
  const registryPath = join(repoRoot, 'data', 'reference-sources.json');
  const fidelityConfigPath = join(site, 'qa', 'fidelity-config.json');
  const toolsManifestPath = join(repoRoot, 'data', 'tools.json');

  const runManifest = loadJsonIfExists(runManifestPath);
  const registry = loadJsonIfExists(registryPath);
  const fidelityConfig = loadJsonIfExists(fidelityConfigPath);
  if (runManifest.found && runManifest.error) {
    violations.push({ rule: 'manifest-unreadable', detail: `qa/reference-sources.json tidak bisa dibaca sebagai JSON: ${runManifest.error}` });
  }
  if (registry.found && registry.error) {
    violations.push({ rule: 'registry-unreadable', detail: `data/reference-sources.json tidak bisa dibaca sebagai JSON: ${registry.error}` });
  }

  const runSources = Array.isArray(runManifest.data?.sources) ? runManifest.data.sources : [];
  const registrySources = Array.isArray(registry.data?.sources) ? registry.data.sources : [];
  const byId = new Map();
  for (const s of [...registrySources, ...runSources]) {
    if (s?.id) byId.set(s.id, s);
  }
  // Referensi yang dipakai stage fidelity juga harus tercatat.
  const fidelitySourceId = fidelityConfig.data?.referenceSource ?? null;
  const declaredIds = new Set(runSources.map((s) => s?.id).filter(Boolean));
  if (fidelitySourceId) declaredIds.add(fidelitySourceId);

  if (declaredIds.size === 0) {
    const result = {
      tool: 'qa-trade-dress.mjs', stage: 'trade-dress', site,
      status: 'NOT_APPLICABLE',
      reason: 'tidak ada referensi yang dideklarasikan untuk run ini (tidak ada qa/reference-sources.json dan tidak ada referenceSource di qa/fidelity-config.json) — guard tidak berlaku, bukan lolos diam-diam',
      violations: [], warnings: [],
      sourcesChecked: [],
      limits: ['checker hanya melihat direktori run + wiring repo; tidak melihat riwayat shell operator atau konfigurasi agen di luar repo'],
      generatedAt: new Date().toISOString(),
    };
    if (outDir) {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'trade-dress.json'), `${JSON.stringify(result, null, 2)}\n`);
    }
    return { report: result, exitCode: 0 };
  }

  // (a) sumber + izin tercatat; (c) Deep mode; (d/e) rebuild/builder.
  const sourcesChecked = [];
  for (const id of declaredIds) {
    const src = byId.get(id);
    if (!src) {
      violations.push({ rule: 'source-unrecorded', source: id, detail: `referensi '${id}' dipakai tapi tidak tercatat di qa/reference-sources.json maupun data/reference-sources.json — sumber + izin tidak tercatat` });
      continue;
    }
    sourcesChecked.push(id);
    if (!src.owner || !String(src.owner).trim()) {
      violations.push({ rule: 'source-no-owner', source: id, detail: `referensi '${id}' tanpa pemilik tercatat (owner)` });
    }
    if (!src.permission || !String(src.permission).trim()) {
      violations.push({ rule: 'source-no-permission', source: id, detail: `referensi '${id}' tanpa izin tercatat (permission) — study hanya untuk referensi yang dimiliki/diizinkan` });
    }
    if (src.deepMode === true) {
      violations.push({ rule: 'deep-mode', source: id, detail: `referensi '${id}' mendeklarasikan deepMode: true — Deep mode DILARANG untuk referensi pihak ketiga (clean-room default)` });
    }
    if (src.mcp === true) {
      violations.push({ rule: 'mcp-declared', source: id, detail: `referensi '${id}' mendeklarasikan mcp: true — MCP craft-anything DILARANG EKSPLISIT di ADES` });
    }
    if (src.rebuild === true) {
      violations.push({ rule: 'rebuild-declared', source: id, detail: `referensi '${id}' mendeklarasikan rebuild: true — builder craft-anything DILARANG di ADES` });
    }
  }

  // (f) pemanggilan terlarang di dalam file run.
  const reportPath = outDir ? join(outDir, 'trade-dress.json') : join(site, 'qa', 'trade-dress.json');
  const referenceInputs = new Set();
  if (fidelityConfig.data?.referencePng) referenceInputs.add(resolve(site, fidelityConfig.data.referencePng));
  if (fidelityConfig.data?.buildPng) referenceInputs.add(resolve(site, fidelityConfig.data.buildPng));
  const files = walkTextFiles(site)
    .filter((p) => resolve(p) !== resolve(reportPath))
    .filter((p) => !BINARY_EXTS.has((p.match(/\.[^.]+$/)?.[0] ?? '').toLowerCase()));
  for (const file of files) {
    let text;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      for (const pat of FORBIDDEN_PATTERNS) {
        if (pat.re.test(lines[i])) {
          violations.push({ rule: pat.name, file: relative(site, file), line: i + 1, detail: `pola terlarang '${pat.name}' terdeteksi di ${relative(site, file)}:${i + 1} — pemakaian MCP/builder/Deep craft-anything DILARANG di ADES` });
        }
      }
    }
  }

  // (b) identitas visual: aset/logo/teks terlarang dari manifest.
  const buildFiles = files.filter((p) => {
    const rel = relative(site, p);
    return rel !== 'qa' && !rel.startsWith('qa/') && !referenceInputs.has(resolve(p));
  });
  for (const id of sourcesChecked) {
    const src = byId.get(id);
    for (const asset of src?.forbiddenAssets ?? []) {
      for (const file of walkTextFiles(site)) {
        if (basename(file) === asset && !referenceInputs.has(resolve(file))) {
          violations.push({ rule: 'copied-asset', source: id, file: relative(site, file), detail: `aset referensi '${asset}' dari '${id}' ditemukan di hasil build — hanya keputusan (token/ritme/struktur) yang boleh diambil, bukan identitas visual` });
        }
      }
    }
    for (const snippet of src?.forbiddenText ?? []) {
      const needle = String(snippet).toLowerCase();
      if (!needle) continue;
      for (const file of buildFiles) {
        let text;
        try {
          text = readFileSync(file, 'utf8');
        } catch {
          continue;
        }
        if (text.toLowerCase().includes(needle)) {
          violations.push({ rule: 'copied-text', source: id, file: relative(site, file), detail: `teks referensi dari '${id}' ditemukan verbatim di ${relative(site, file)} — hanya keputusan yang boleh diambil, bukan teks/identitas referensi` });
          break;
        }
      }
    }
  }

  // (f) wiring repo: entri craft-anything di data/tools.json tidak boleh menyebut mcp/rebuild.
  const toolsManifest = loadJsonIfExists(toolsManifestPath);
  if (toolsManifest.found && toolsManifest.data) {
    const entry = (toolsManifest.data.tools ?? []).find((t) => t.slug === 'craft-anything');
    if (entry && /mcp|rebuild/i.test(`${entry.command ?? ''} ${entry.cli ?? ''}`)) {
      violations.push({ rule: 'manifest-wiring', detail: 'data/tools.json entri craft-anything menyebut mcp/rebuild — wiring repo melanggar larangan builder/MCP' });
    }
  }

  // Advisory Fase 22: token build vs brands.json (peringatan, bukan pelanggaran).
  const contractPath = join(site, 'visual-contract.json');
  const brandsPath = join(repoRoot, 'data', 'reference-learnings', 'brands.json');
  if (existsSync(contractPath) && existsSync(brandsPath)) {
    try {
      const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
      const brandsData = JSON.parse(readFileSync(brandsPath, 'utf8'));
      const found = tradeDressGuard({
        tokens: contract.palette?.tokens ?? [],
        displayFamily: contract.type?.families?.[0] ?? null,
        brandsData,
      });
      for (const w of found) warnings.push({ rule: 'trade-dress-token', brand: w.brand, detail: w.note });
    } catch {
      // Kontrak/brand tidak bisa dibaca: bukan pelanggaran guard ini.
    }
  }

  const status = violations.length ? 'FAIL' : 'PASS';
  const report = {
    tool: 'qa-trade-dress.mjs',
    stage: 'trade-dress',
    site,
    status,
    reason: violations.length ? `${violations.length} pelanggaran trade-dress` : 'tidak ada pelanggaran trade-dress pada referensi yang dideklarasikan',
    violations,
    warnings,
    sourcesChecked,
    limits: [
      'checker hanya melihat direktori run + wiring repo (data/tools.json); tidak melihat riwayat shell operator atau konfigurasi agen di luar repo',
      'penyalinan yang diparafrase ulang (teks ditulis ulang, warna digeser) tidak terdeteksi — tetap tanggung jawab operator',
      'cek token vs brand bersifat advisory (hex cocok bisa kebetulan); putusan akhir di tangan operator',
    ],
    generatedAt: new Date().toISOString(),
  };
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, 'trade-dress.json'), `${JSON.stringify(report, null, 2)}\n`);
  }
  return { report, exitCode: status === 'PASS' ? 0 : 1 };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const positional = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') opts.out = argv[++i];
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/qa-trade-dress.mjs <site-dir> [--out <qa-dir>]');
      process.exit(0);
    } else if (a.startsWith('--')) {
      console.error(`unknown flag ${a}`);
      process.exit(2);
    } else positional.push(a);
  }
  if (positional.length !== 1) {
    console.error('Usage: node scripts/qa-trade-dress.mjs <site-dir> [--out <qa-dir>]');
    process.exit(2);
  }
  const siteDir = resolve(positional[0]);
  const outDir = resolve(opts.out ?? join(siteDir, 'qa'));
  const { report, exitCode } = checkTradeDress(siteDir, { outDir });
  console.log(`\nTRADE-DRESS ${report.status} — ${report.reason}`);
  for (const v of report.violations) console.log(`  FAIL ${v.rule} — ${v.detail}`);
  for (const w of report.warnings) console.log(`  WARN ${w.rule} — ${w.detail}`);
  console.log(`Report: ${join(outDir, 'trade-dress.json')}`);
  process.exit(exitCode);
}
