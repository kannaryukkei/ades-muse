#!/usr/bin/env node
/**
 * qa-direction-distance.mjs — ADES Fase 27 (Pekerja 2): check jarak direction.
 *
 * Menilai apakah direction/deal baru CUKUP BERBEDA dari deal-deal
 * sebelumnya — dengan membandingkan NILAI deal sebenarnya, bukan slug.
 *
 * Latar (13 Des 2026): Kopi Kertajaya menurunkan deal IDENTIK dengan
 * Kalimas di semua sumbu bernilai (palet #211812/#33271F/#E9E9E7/
 * #962C3F/#6E6153/#FFFFFF, Manrope, full-bleed-photo, lightbox-gallery,
 * grid 1280/6/24, ritme LY-S3) dan tidak ada yang menangkapnya — karena
 * `historyTuple` hanya berisi slug (beda slug → lolos) dan gate
 * kelengkapan Fase 25 hanya mengecek sumbu TERISI, bukan BERBEDA.
 * Board Kopi DITOLAK di gate ronde 1 karena itu. Check ini menutup
 * lubang tersebut: "beda dari deal sebelumnya" menjadi check enforced.
 *
 * Yang dibandingkan (sumbu bernilai, masing-masing 1 poin jarak bila
 * BERBEDA):
 * - palet, per posisi dalam urutan 6 peran kanonik deal
 *   (ground/band/canvas/primary/muted/field) — posisi, BUKAN nama token:
 *   nama token boleh berbeda antar deal (mis. katalog memakai
 *   ink/slate/paper/orange/steel/white), tapi urutan perannya kanonik
 *   (direction.mjs membangun 6 token dalam urutan peran yang sama).
 *   Label sumbu menampilkan nama token kedua sisi agar perbedaan nama
 *   terlihat, bukan disembunyikan.
 * - typePairing display + text (dua sumbu terpisah — satu keluarga yang
 *   dipakai display+text lalu diganti menghitung 2).
 * - hero id, moment id.
 * - layout grid (contentMaxWidthPx/columns/gutterPx sebagai satu
 *   tanda tangan) dan layout spacing (sectionPaddingPx + SIKLUS gap,
 *   bukan array mentah: jumlah section berasal dari brief, keputusan
 *   desainnya adalah puncak padding + siklus gap-nya — mis. LY-S3
 *   [120,128,160] — sehingga [120,128,160,120,128,160] dan
 *   [120,128,160,120,128,160,120,128] adalah ritme yang SAMA).
 * - anatomi / motion / densitas — HANYA bila ada di KEDUA deal
 *   (dibandingkan sebagai JSON kanonik; bentuk slot boleh berubah,
 *   checker tahan terhadap perubahan bentuk). Ada di satu sisi saja →
 *   "not_comparable" (bukan sama, bukan beda), dikeluarkan dari
 *   penyebut. Tidak ada di kedua sisi → sumbu tidak dicatat sama sekali.
 *
 * Ambang (definisi formal + alasan: docs/qa/direction-distance.md):
 * MIN_DIFFERENT_AXES = 4 — direction baru lolos hanya bila BERBEDA
 * dari SETIAP pendahulu pada >= 4 sumbu bernilai. Kalimas-vs-Kalimas
 * (jarak 0) FAIL; konstruksi "genuinely beda" (ubah aksen + hero +
 * display + text = jarak 4) PASS.
 *
 * Pendahulu "diri sendiri" dilewati: baseline Kalimas dilewati bila
 * identitas deal baru SAMA dengan identitas baseline (deal itu ADALAH
 * Kalimas — deal pertama, tanpa pendahulu). Identitas = sufiks
 * "ref-derived:<nama>" pada palette.id, atau slug direction, atau
 * palette.id. File direction ronde sebelumnya TIDAK PERNAH dilewati
 * atas dasar identitas — ronde baru yang menghasilkan deal yang sama
 * dengan ronde yang ditolak operator HARUS gagal.
 *
 * Tanpa pendahulu yang bisa dibandingkan → status NOT_APPLICABLE,
 * lolos dengan alasan (bukan FAIL): deal pertama tidak punya pembanding.
 *
 * Checker ini TIDAK memakai historyTuple (3 slot slug di
 * scripts/direction.mjs: palette|hero|moment) dan TIDAK membutuhkannya
 * diubah — file direction sudah membawa nilai deal lengkap, checker
 * membaca deal langsung. Lihat docs/qa/direction-distance.md §5.
 *
 * Usage:
 *   node scripts/qa-direction-distance.mjs <direction-baru.json>
 *     [--baseline <file>] [--no-baseline] [--previous <file> ...]
 *     [--threshold <n>] [--out <report.json>]
 *   Baseline default: test/fixtures/kalimas-deal-baseline.json.
 *   --previous: file direction ronde sebelumnya (boleh diulang; selalu
 *     dibandingkan, tidak pernah dilewati sebagai "diri sendiri").
 *   Exit 0 PASS (termasuk NOT_APPLICABLE) · 1 FAIL · 2 usage error.
 *   Laporan JSON: {tool, pass, status, threshold, minDistance,
 *     comparableAxes, predecessors, failures, newIdentity, generatedAt}.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');
export const DEFAULT_BASELINE = resolve(REPO_ROOT, 'test', 'fixtures', 'kalimas-deal-baseline.json');

/**
 * Ambang jarak minimum: jumlah sumbu bernilai yang harus BERBEDA dari
 * setiap pendahulu. Alasan kalibrasi: docs/qa/direction-distance.md §3.
 */
export const MIN_DIFFERENT_AXES = 4;

/** Urutan 6 peran kanonik palet deal (posisi, bukan nama token). */
export const PALETTE_ROLE_NAMES = ['ground', 'band', 'canvas', 'primary', 'muted', 'field'];

/** Sumbu yang selalu dibandingkan (bila nilainya ada di kedua sisi). */
export const CORE_AXES = [
  ...PALETTE_ROLE_NAMES.map((r) => `palette.${r}`),
  'type.display',
  'type.text',
  'hero',
  'moment',
  'layout.grid',
  'layout.spacing',
];

/** Sumbu opsional — hanya bila ada di kedua deal. */
export const OPTIONAL_AXES = ['anatomi', 'motion', 'densitas'];

/** Ambil deal dari record direction ({deal}), fixture ({deal, ...}), atau deal telanjang. */
export function extractDeal(record) {
  if (!record || typeof record !== 'object') return null;
  if (record.deal && typeof record.deal === 'object') return record.deal;
  if (record.palette || record.hero || record.moment || record.layout) return record;
  return null;
}

/**
 * Identitas sebuah deal — dipakai HANYA untuk mengenali "pendahulu ini
 * adalah diri sendiri" (baseline Kalimas vs deal Kalimas itu sendiri).
 * Urutan: sufiks "ref-derived:<nama>" pada palette.id (nama situs yang
 * menurunkan deal), lalu slug direction, lalu palette.id mentah.
 * Mengembalikan null bila tidak ada identitas yang bisa diturunkan.
 */
export function dealIdentity(record) {
  if (!record || typeof record !== 'object') return null;
  const deal = extractDeal(record);
  const paletteId = deal?.palette?.id;
  if (typeof paletteId === 'string' && paletteId.startsWith('ref-derived:')) {
    return paletteId.slice('ref-derived:'.length);
  }
  if (typeof record.slug === 'string' && record.slug.length > 0) return record.slug;
  if (typeof paletteId === 'string' && paletteId.length > 0) return paletteId;
  return null;
}

/** Normalisasi hex: huruf besar, tanpa spasi. Bukan hex → null. */
function normHex(value) {
  if (typeof value !== 'string') return null;
  const h = value.trim().toUpperCase();
  return /^#([0-9A-F]{6}|[0-9A-F]{3})$/.test(h) ? h : null;
}

/** Siklus minimal sebuah array gap: p terkecil sehingga arr[i] == arr[i % p]. */
function gapCycle(gaps) {
  const n = gaps.length;
  for (let p = 1; p <= n; p++) {
    let ok = true;
    for (let i = 0; i < n; i++) {
      if (gaps[i] !== gaps[i % p]) { ok = false; break; }
    }
    if (ok) return gaps.slice(0, p);
  }
  return gaps.slice();
}

/** JSON kanonik (kunci terurut) agar perbandingan slot tidak sensitif urutan kunci. */
function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`;
}

function asText(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return canonicalJson(value);
}

/**
 * Nilai tiap sumbu dari satu deal, sebagai {value, label} per sumbu —
 * value null berarti sumbu tidak ada di deal ini.
 */
function dealAxisValues(deal) {
  const values = {};
  const tokens = Array.isArray(deal?.palette?.tokens) ? deal.palette.tokens : [];
  PALETTE_ROLE_NAMES.forEach((role, i) => {
    const tok = tokens[i] ?? null;
    values[`palette.${role}`] = {
      value: tok ? normHex(tok.hex) : null,
      label: `palette.${role}`,
      rawName: tok?.name ?? null,
    };
  });
  values['type.display'] = { value: asText(deal?.typePairing?.display), label: 'type.display' };
  values['type.text'] = { value: asText(deal?.typePairing?.text), label: 'type.text' };
  values.hero = { value: asText(deal?.hero?.id), label: 'hero' };
  values.moment = { value: asText(deal?.moment?.id), label: 'moment' };
  const grid = deal?.layout?.grid;
  values['layout.grid'] = {
    value: (grid && grid.contentMaxWidthPx !== undefined && grid.columns !== undefined && grid.gutterPx !== undefined)
      ? `${grid.contentMaxWidthPx}/${grid.columns}/${grid.gutterPx}`
      : null,
    label: 'layout.grid (max/cols/gutter)',
  };
  const spacing = deal?.layout?.spacing;
  const gaps = Array.isArray(spacing?.sectionGapsPx) && spacing.sectionGapsPx.length > 0
    ? spacing.sectionGapsPx : null;
  values['layout.spacing'] = {
    value: (spacing?.sectionPaddingPx !== undefined && gaps)
      ? `pad=${spacing.sectionPaddingPx};gaps=${gapCycle(gaps).join(',')}`
      : null,
    label: 'layout.spacing (padding + siklus gap)',
  };
  // Kunci slot di deal memakai nama Inggris (anatomy/density), bukan
  // nama sumbu Indonesia — peta eksplisit agar checker membaca slot
  // yang benar (Fase 27 integrasi: pembacaan deal['anatomi']/
  // deal['densitas'] selalu null pada deal nyata dan mendiamkan 2 dari
  // 3 slot).
  const SLOT_KEYS = { anatomi: 'anatomy', motion: 'motion', densitas: 'density' };
  for (const axis of OPTIONAL_AXES) {
    const slot = deal?.[SLOT_KEYS[axis]];
    values[axis] = {
      value: (slot === null || slot === undefined) ? null : canonicalJson(slot),
      label: axis,
    };
  }
  return values;
}

/**
 * Label sumbu palet: menampilkan nama token KEDUA sisi bila berbeda,
 * agar perbedaan nama tidak disembunyikan (mis. katalog "ink" vs deal
 * "ground" pada posisi peran yang sama).
 */
function paletteLabel(axis, av, bv) {
  if (axis.startsWith('palette.') && av.rawName && bv.rawName && av.rawName !== bv.rawName) {
    return `${av.label} (baru: ${av.rawName}; dulu: ${bv.rawName})`;
  }
  return av.label;
}

/**
 * Bandingkan dua deal sumbu demi sumbu.
 * Mengembalikan {axes: [{axis, label, status, newValue, prevValue, note}],
 *   distance, comparable} — distance = jumlah sumbu BERBEDA;
 * comparable = jumlah sumbu yang bisa dibandingkan (bukan not_comparable).
 * Sumbu opsional yang tidak ada di KEDUA sisi tidak dicatat sama sekali.
 */
export function compareDirectionDeals(newDeal, prevDeal) {
  const a = dealAxisValues(newDeal ?? {});
  const b = dealAxisValues(prevDeal ?? {});
  const axes = [];
  let distance = 0;
  let comparable = 0;
  for (const axis of [...CORE_AXES, ...OPTIONAL_AXES]) {
    const av = a[axis];
    const bv = b[axis];
    const isOptional = OPTIONAL_AXES.includes(axis);
    if (av.value === null && bv.value === null) {
      // Tidak ada di kedua sisi: bukan bukti sama maupun beda — sumbu
      // tidak dicatat (menyebutnya "not_comparable" di tiap laporan
      // hanya menambah derau pada deal Kalimas yang memang tidak
      // membawa slot itu).
      if (!isOptional) {
        axes.push({ axis, label: av.label, status: 'not_comparable', newValue: null, prevValue: null, note: 'tidak ada di kedua deal' });
      }
      continue;
    }
    if (av.value === null || bv.value === null) {
      axes.push({
        axis, label: paletteLabel(axis, av, bv), status: 'not_comparable',
        newValue: av.value, prevValue: bv.value,
        note: av.value === null ? 'tidak ada di direction baru' : 'tidak ada di deal sebelumnya',
      });
      continue;
    }
    comparable += 1;
    const label = paletteLabel(axis, av, bv);
    if (av.value === bv.value) {
      axes.push({ axis, label, status: 'same', newValue: av.value, prevValue: bv.value, note: '' });
    } else {
      distance += 1;
      axes.push({ axis, label, status: 'different', newValue: av.value, prevValue: bv.value, note: '' });
    }
  }
  return { axes, distance, comparable };
}

/**
 * Nilai jarak satu direction baru terhadap daftar pendahulu.
 *
 * predecessors: [{label, record, skipIfSameIdentity}] — record berupa
 *   direction ({deal}), fixture ({deal, ...}), atau deal telanjang.
 *   skipIfSameIdentity=true hanya untuk baseline Kalimas (deal itu
 *   sendiri bukan pendahulu); file ronde sebelumnya selalu dibandingkan.
 * opts.threshold: default MIN_DIFFERENT_AXES.
 *
 * Mengembalikan {pass, status, threshold, minDistance, comparableAxes,
 *   predecessors: [{label, identity, skippedAsSelf, error, distance,
 *   comparable, axes}], failures, newIdentity}.
 * status: 'pass' | 'fail' | 'not_applicable' (tidak ada pendahulu yang
 *   bisa dibandingkan — deal pertama, lolos dengan alasan).
 */
export function evaluateDirectionDistance(newRecord, predecessors, opts = {}) {
  const threshold = Number.isInteger(opts.threshold) && opts.threshold >= 0
    ? opts.threshold : MIN_DIFFERENT_AXES;
  const newDeal = extractDeal(newRecord);
  const newIdentity = dealIdentity(newRecord);
  if (!newDeal) {
    return {
      pass: false, status: 'fail', threshold, minDistance: null, comparableAxes: 0,
      predecessors: [], failures: ['direction baru tidak membawa deal — jarak tidak bisa dinilai'],
      newIdentity,
    };
  }
  const results = [];
  const failures = [];
  for (const p of predecessors ?? []) {
    const prevDeal = extractDeal(p.record);
    const prevIdentity = dealIdentity(p.record);
    if (!prevDeal) {
      results.push({ label: p.label, identity: prevIdentity, skippedAsSelf: false, error: 'file pendahulu tidak membawa deal — tidak bisa dibandingkan', distance: null, comparable: 0, axes: [] });
      failures.push(`pendahulu "${p.label}" tidak membawa deal — jarak tidak bisa diverifikasi (fail-closed)`);
      continue;
    }
    if (p.skipIfSameIdentity && newIdentity && prevIdentity && newIdentity === prevIdentity) {
      results.push({ label: p.label, identity: prevIdentity, skippedAsSelf: true, error: null, distance: null, comparable: 0, axes: [], note: `pendahulu adalah deal itu sendiri (identitas "${newIdentity}") — bukan pembanding` });
      continue;
    }
    const { axes, distance, comparable } = compareDirectionDeals(newDeal, prevDeal);
    results.push({ label: p.label, identity: prevIdentity, skippedAsSelf: false, error: null, distance, comparable, axes });
    if (distance < threshold) {
      failures.push(`jarak direction baru vs "${p.label}" hanya ${distance} sumbu berbeda (ambang ${threshold}) — terlalu dekat; ubah arah pada >= ${threshold} sumbu bernilai, jangan hanya ganti nama/slug`);
    }
  }
  const compared = results.filter((r) => !r.skippedAsSelf && !r.error);
  if (compared.length === 0) {
    return {
      pass: true, status: 'not_applicable', threshold, minDistance: null,
      comparableAxes: 0, predecessors: results,
      failures: [],
      newIdentity,
      note: 'tidak ada pendahulu yang bisa dibandingkan — deal pertama (atau satu-satunya pendahulu adalah deal itu sendiri); check tercatat NOT_APPLICABLE, bukan FAIL',
    };
  }
  const minDistance = Math.min(...compared.map((r) => r.distance));
  const comparableAxes = compared[0]?.comparable ?? 0;
  return {
    pass: failures.length === 0,
    status: failures.length === 0 ? 'pass' : 'fail',
    threshold, minDistance, comparableAxes,
    predecessors: results, failures, newIdentity,
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function usage() {
  return `Usage: node scripts/qa-direction-distance.mjs <direction-baru.json> [--baseline <file>] [--no-baseline] [--previous <file> ...] [--threshold <n>] [--out <report.json>]
  Exit 0 PASS (termasuk NOT_APPLICABLE) · 1 FAIL · 2 usage error.
  Menilai jarak nilai deal baru terhadap deal-deal sebelumnya (baseline Kalimas + file ronde sebelumnya).`;
}

function readJsonOrNull(path) {
  try {
    return { data: JSON.parse(readFileSync(path, 'utf8')), error: null };
  } catch (e) {
    return { data: null, error: e.message };
  }
}

function main(argv) {
  const args = argv.slice(2);
  const positional = [];
  let baseline = DEFAULT_BASELINE;
  let useBaseline = true;
  const previousFiles = [];
  let threshold = MIN_DIFFERENT_AXES;
  let out = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--baseline') baseline = resolve(args[++i]);
    else if (a === '--no-baseline') useBaseline = false;
    else if (a === '--previous') previousFiles.push(resolve(args[++i]));
    else if (a === '--threshold') threshold = Number(args[++i]);
    else if (a === '--out') out = args[++i];
    else if (a === '--help' || a === '-h') {
      console.log(usage());
      process.exit(0);
    } else if (a.startsWith('--')) {
      console.error(`qa-direction-distance: argumen tidak dikenal: ${a}\n${usage()}`);
      process.exit(2);
    } else positional.push(a);
  }
  if (positional.length !== 1 || !Number.isInteger(threshold) || threshold < 0) {
    console.error(usage());
    process.exit(2);
  }
  const newPath = resolve(positional[0]);
  const { data: newRecord, error: newError } = readJsonOrNull(newPath);
  const predecessors = [];
  const loadFailures = [];
  if (newError) {
    loadFailures.push(`direction baru tidak bisa dibaca sebagai JSON: ${newError}`);
  }
  if (useBaseline) {
    if (!existsSync(baseline)) {
      loadFailures.push(`baseline tidak ditemukan: ${baseline} — jarak tidak bisa diverifikasi (fail-closed)`);
    } else {
      const { data, error } = readJsonOrNull(baseline);
      if (error) loadFailures.push(`baseline tidak bisa dibaca sebagai JSON: ${error}`);
      else predecessors.push({ label: 'kalimas-baseline', record: data, skipIfSameIdentity: true });
    }
  }
  for (const f of previousFiles) {
    if (!existsSync(f)) {
      loadFailures.push(`file ronde sebelumnya tidak ditemukan: ${f}`);
      continue;
    }
    const { data, error } = readJsonOrNull(f);
    if (error) loadFailures.push(`file ronde sebelumnya tidak bisa dibaca sebagai JSON (${f}): ${error}`);
    else predecessors.push({ label: `previous:${f}`, record: data, skipIfSameIdentity: false });
  }
  const result = newError || loadFailures.length > 0
    ? {
        pass: false, status: 'fail', threshold, minDistance: null, comparableAxes: 0,
        predecessors: predecessors.map((p) => ({ label: p.label, identity: dealIdentity(p.record), skippedAsSelf: false, error: null, distance: null, comparable: 0, axes: [] })),
        failures: [...(newError ? [`direction baru tidak bisa dibaca sebagai JSON: ${newError}`] : []), ...loadFailures],
        newIdentity: newRecord ? dealIdentity(newRecord) : null,
      }
    : evaluateDirectionDistance(newRecord, predecessors, { threshold });
  const report = {
    tool: 'qa-direction-distance.mjs',
    direction: newPath,
    pass: result.pass,
    status: result.status,
    threshold: result.threshold,
    minDistance: result.minDistance,
    comparableAxes: result.comparableAxes,
    predecessors: result.predecessors,
    failures: result.failures,
    newIdentity: result.newIdentity,
    ...(result.note ? { note: result.note } : {}),
    generatedAt: new Date().toISOString(),
  };
  const verdict = report.status === 'pass' ? 'PASS' : report.status === 'not_applicable' ? 'NOT_APPLICABLE' : 'FAIL';
  if (report.status === 'not_applicable') {
    console.log(`DIRECTION-DISTANCE ${verdict} — ${report.note}`);
  } else if (report.pass) {
    console.log(`DIRECTION-DISTANCE PASS — jarak minimum ${report.minDistance}/${report.comparableAxes} sumbu berbeda (ambang ${report.threshold}) terhadap ${report.predecessors.filter((p) => !p.skippedAsSelf).length} pendahulu`);
  } else {
    console.log(`DIRECTION-DISTANCE FAIL — jarak minimum ${report.minDistance ?? '?'} sumbu berbeda (ambang ${report.threshold})`);
  }
  for (const f of report.failures) console.log(`  FAIL  ${f}`);
  for (const p of report.predecessors) {
    if (p.skippedAsSelf) {
      console.log(`  LEWATI  ${p.label} — ${p.note ?? 'deal itu sendiri'}`);
    } else if (p.distance !== null && p.distance !== undefined) {
      console.log(`  vs ${p.label}: jarak ${p.distance}/${p.comparable} sumbu berbeda`);
      for (const ax of p.axes) {
        if (ax.status === 'different') console.log(`    BEDA  ${ax.label}: "${ax.newValue}" vs "${ax.prevValue}"`);
        else if (ax.status === 'not_comparable') console.log(`    ?     ${ax.label}: ${ax.note}`);
      }
    }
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
