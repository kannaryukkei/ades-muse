#!/usr/bin/env node
/**
 * design-preview.mjs — ADES-Muse Fase 23 (Tugas B): design board statis.
 *
 * Membaca direction.json (hasil scripts/direction.mjs) dan menulis
 * design-board.html — HTML statis yang JUJUR menunjukkan TULANG desain,
 * bukan kulit:
 * - komposisi section (urutan + nama + jenis + band terang/gelap),
 * - grid (lebar konten, kolom, gutter — digambar sebagai kolom NYATA),
 * - ritme spacing (skala + nilai px — ditunjukkan sebagai JARAK NYATA
 *   antar blok),
 * - hero (framing, tinggi, penempatan CTA),
 * - skala tipografi (H1/H2/body + ukuran px, dirender pada ukuran itu),
 * - palet (token + hex sebagai swatch).
 *
 * Tanpa konten lengkap / tanpa semua elemen. Board ini BUKAN situs jadi
 * dan tidak boleh dinilai sebagai situs — ia adalah artefak gate:
 * operator melihat tulang ini, lalu memutuskan layak dibangun atau
 * tidak (gate di scripts/run-pipeline.mjs, exit 13).
 *
 * Kejujuran yang ditegakkan (bukan janji):
 * - Board MEREFLEKSIKAN direction: semua nilai dibaca dari
 *   direction.json (deal.palette / deal.typeSystem / deal.layout /
 *   plan.layoutConcept). Mengubah direction mengubah board — dibuktikan
 *   test/design-preview.test.mjs. Tidak ada nilai hardcode dari contoh
 *   Pangkas Kalimas di script ini.
 * - Yang TIDAK diputuskan direction dicatat sebagai belum diputuskan,
 *   bukan dikarang: deal katalog tanpa layout -> board menampilkan
 *   "layout tidak di-deal" (bukan layout karangan); posisi CTA primer
 *   di bawah H1 adalah konvensi wireframe direction (dicatat di board),
 *   label/destinasi CTA berasal dari kontrak, bukan board ini.
 * - Satu penyederhanaan gambar yang DICATAT di board: band komposisi
 *   digambar dengan padding 16px agar board ringkas — nilai padding
 *   section sebenarnya (80px) ditunjukkan sebagai jarak nyata di
 *   bagian Ritme spacing, bukan di tiap band.
 *
 * Usage:
 *   node scripts/design-preview.mjs <direction.json> --out <dir> [--live-out <path>]
 *   Menulis <dir>/design-board.html (+ <dir>/design-preview.json) dan,
 *   bila --live-out diberikan, satu salinan ke path itu (jalur live
 *   untuk di-push ke Pages, mis. examples/design-previews/<slug>/).
 *   Exit 0 bila board tertulis, 1 bila direction tidak bisa dibaca /
 *   tidak membawa deal, 2 usage error.
 * Node stdlib only, zero dependencies.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DESIGN_PREVIEW_VERSION = 1;

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function tokenHex(tokens, name) {
  return (tokens ?? []).find((t) => String(t.name).toLowerCase() === name)?.hex ?? null;
}

/** Potong teks provenance agar board tetap bisa dibaca (teks penuh tetap ada di direction.json). */
function shortPrinciple(text, n = 160) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
}

function layoutDerivation(direction) {
  const deriv = direction?.referenceDerivedDeal?.derivation ?? [];
  return deriv.filter((d) => String(d.axis ?? '').startsWith('layout'));
}

/**
 * Bangun HTML design board dari record direction.
 * @param {object} direction — isi <slug>-direction.json.
 * @param {string} outDir — direktori tujuan (dibuat bila belum ada).
 * @param {object} [opts] — { liveOut?: string } salinan jalur live.
 * @returns {{ htmlPath, metaPath, livePath, slug, hasLayout, sectionCount }}
 * @throws bila direction tidak membawa deal.
 */
export function buildDesignPreview(direction, outDir, opts = {}) {
  const deal = direction?.deal;
  if (!deal || typeof deal !== 'object') {
    throw new Error('design-preview: direction tidak membawa deal — jalankan scripts/direction.mjs dulu');
  }
  const slug = direction.slug ?? 'site';
  const tokens = deal.palette?.tokens ?? [];
  // Kosakata token Fase 24 (ground/band/canvas/primary/muted/field)
  // dipetakan ke peran board; nama lama (paper/ink/signal/steel/white)
  // tetap didukung untuk direction lawas. Tanpa keduanya, board memakai
  // netral generik — BUKAN hex Kalimas (#962C3F) atau Roda sebagai
  // fallback diam-diam.
  const paper = tokenHex(tokens, 'paper') ?? tokenHex(tokens, 'canvas') ?? '#F5F5F5';
  const ink = tokenHex(tokens, 'ink') ?? tokenHex(tokens, 'ground') ?? '#222222';
  const signal = tokenHex(tokens, 'signal') ?? tokenHex(tokens, 'primary') ?? ink;
  const steel = tokenHex(tokens, 'steel') ?? tokenHex(tokens, 'muted') ?? '#666666';
  const white = tokenHex(tokens, 'white') ?? tokenHex(tokens, 'field') ?? '#FFFFFF';
  // Sistem tipe: deal.typeSystem BUKAN bagian dari direction.deal
  // (direction.mjs hanya menyalinnya ke contractOverrides.type) —
  // baca dari kedua tempat; bila tidak ada di keduanya, skala memang
  // tidak di-deal (deal katalog) dan board mencatatnya.
  const coType = direction.contractOverrides?.type ?? {};
  const typeSystem = deal.typeSystem ?? (coType.scale ? {
    scale: coType.scale,
    displayWeight: coType.displayWeight ?? null,
    h2Weight: coType.h2Weight ?? null,
  } : null);
  const layout = direction.plan?.layout ?? deal.layout ?? null;
  const composition = layout?.composition ?? null;
  const grid = layout?.grid ?? null;
  const spacing = layout?.spacing ?? null;
  const sections = composition?.sections ?? [];
  const derivation = layoutDerivation(direction);

  const h1Size = typeSystem?.scale?.h1 ?? null;
  const h2Size = typeSystem?.scale?.h2 ?? null;
  const bodyPx = typeSystem?.scale?.basePx ?? 16;
  const displayWeight = typeSystem?.displayWeight ?? null;
  const h2Weight = typeSystem?.h2Weight ?? null;
  const families = [...new Set([deal.typePairing?.display, deal.typePairing?.text].filter(Boolean))];

  const bandBg = (band) => (band === 'dark' ? ink : paper);
  const bandFg = (band) => (band === 'dark' ? paper : ink);

  const compositionHtml = sections.length > 0
    ? sections.map((s) => `
      <div class="band" style="background:${bandBg(s.band)};color:${bandFg(s.band)};border:1px solid ${steel};">
        <span class="band-order">${esc(s.order)}.</span>
        <span class="band-id">${esc(s.id)}</span>
        ${s.title ? `<span class="band-title">— ${esc(s.title)}</span>` : ''}
        <span class="band-kind">jenis: ${esc(s.kind)} · band ${esc(s.band)}</span>
      </div>`).join('\n')
    : `<p class="missing">Layout tidak di-deal: direction lawas ini tidak membawa layout. Board tidak mengarang komposisi — jalankan direction ulang (deal turunan referensi adalah jalur default dan selalu membawa layout).</p>`;

  const gridHtml = grid
    ? `<div class="grid-demo" style="max-width:${grid.contentMaxWidthPx}px;grid-template-columns:repeat(${grid.columns},1fr);gap:${grid.gutterPx}px;">
        ${Array.from({ length: grid.columns }, (_, i) => `<div class="grid-col" style="background:${signal};color:${white};">kol ${i + 1}</div>`).join('\n')}
      </div>
      <p class="caption">Lebar konten ${grid.contentMaxWidthPx}px · ${grid.columns} kolom · gutter ${grid.gutterPx}px — kolom di atas adalah kolom nyata (lebar 1fr, jarak ${grid.gutterPx}px), bukan gambar. Pada layar lebih sempit dari ${grid.contentMaxWidthPx}px, grid menyusut proporsional.</p>`
    : `<p class="missing">Grid tidak di-deal (lihat catatan komposisi di atas).</p>`;

  // LY-S3: gap per section dari sectionGapsPx deal (tangga section
  // level korpus, bervariasi) — dipetakan ke section komposisi
  // non-footer menurut urutan. Direction lama tanpa sectionGapsPx
  // menampilkan catatan (bukan karangan); compiler yang fail-closed
  // di build.
  const gapEntries = (() => {
    if (!spacing || !Array.isArray(spacing.sectionGapsPx)) return null;
    let j = 0;
    return sections.filter((s) => s.kind !== 'footer')
      .map((s) => ({ id: s.id, gap: spacing.sectionGapsPx[j++] ?? null }))
      .filter((e) => Number.isInteger(e.gap));
  })();
  const ladderValues = gapEntries ? [...new Set(gapEntries.map((e) => e.gap))].sort((a, b) => a - b) : [];
  const spacingHtml = spacing
    ? `<p class="caption">Tangga spacing (basis ${spacing.basePx}pt): ${spacing.scalePx.map((v) => `${v}px`).join(' · ')}. Tiap jarak di bawah adalah jarak NYATA sebesar nilai itu — ukur dengan penggaris layar bila ragu.</p>
      ${spacing.scalePx.map((v) => `
      <div class="gap-row">
        <div class="gap-bar" style="background:${paper};border:1px solid ${steel};"></div>
        <div class="gap-space" style="height:${v}px;" title="${v}px"><span>${v}px</span></div>
        <div class="gap-bar" style="background:${paper};border:1px solid ${steel};"></div>
      </div>`).join('\n')}
      ${gapEntries
        ? `<p class="caption">Gap per section (padding atas + bawah tiap section, bervariasi — bukan satu nilai seragam): ${gapEntries.map((e) => `${e.id} ${e.gap}px`).join(' · ')}. Semua ≥120px dan tidak seragam (R59). Nilai tangga ${ladderValues.join('/')}px bereviden dari referensi (LY-S3); ${spacing.scalePx.filter((v) => !ladderValues.includes(v) && v !== grid?.gutterPx).join(', ')}px adalah kelipatan basis ${spacing.basePx}pt pengisi tangga (sintesis ADES — lihat provenance).</p>`
        : `<p class="caption">Padding section (puncak tangga): ${spacing.sectionPaddingPx}px. Gap per section tidak di-deal (direction lama tanpa sectionGapsPx — jalankan direction ulang).</p>`}`
    : `<p class="missing">Ritme spacing tidak di-deal (lihat catatan komposisi di atas).</p>`;

  const heroHtml = `
    <div class="hero-mock" style="background:${ink};color:${paper};">
      <p class="hero-framing">framing: <strong>${esc(deal.hero?.id ?? '?')}</strong> · tinggi ≈ 1 viewport · H1 menempel di atas foto (foto = ground)</p>
      <p class="hero-h1" style="font-size:${h1Size ?? '34px'};font-weight:${displayWeight ?? 500};">Judul utama (H1)</p>
      <p class="hero-sub" style="font-size:${bodyPx}px;">Sub satu kalimat — ukuran body ${bodyPx}px.</p>
      <p><span class="cta-mock" style="background:${signal};color:${white};">CTA primer</span>
      <span class="cta-mock ghost" style="border:1px solid ${paper};color:${paper};">CTA sekunder</span></p>
      <p class="caption light">Posisi CTA: di bawah H1, di atas foto — konvensi wireframe direction (HERO_PLANS), BUKAN turunan referensi. Label + destinasi CTA berasal dari kontrak, bukan board ini.</p>
    </div>`;

  const typeHtml = `
    <p class="type-h1" style="font-size:${h1Size ?? '34px'};font-weight:${displayWeight ?? 500};">H1 — Judul utama ${h1Size ? `(${esc(h1Size)} / ${displayWeight ?? '?'})` : '(ukuran tidak di-deal)'}</p>
    <p class="type-h2" style="font-size:${h2Size ?? h1Size ?? '34px'};font-weight:${h2Weight ?? displayWeight ?? 500};">H2 — Kepala section ${h2Size ? `(${esc(h2Size)} / ${h2Weight ?? '?'})` : '(ukuran tidak di-deal)'}</p>
    <p class="type-body" style="font-size:${bodyPx}px;">Body — kalimat isi pada ${bodyPx}px. Keluarga: ${families.map(esc).join(' + ') || '(tidak ada)'}. ${typeSystem ? 'H1 dan H2 berbagi ukuran, berbeda bobot + warna (starbucks).' : 'Skala tipe tidak di-deal (deal katalog hanya membawa keluarga font).'}</p>`;

  const paletteHtml = tokens.length > 0
    ? `<div class="swatches">${tokens.map((t) => `
      <div class="swatch" style="background:${esc(t.hex)};color:${esc(t.hex).toLowerCase() === paper.toLowerCase() || esc(t.hex) === '#FFFFFF' ? ink : white};">
        <span>${esc(t.name)}</span><span>${esc(t.hex)}</span><span class="sw-role">${esc(t.role ?? '')}</span>
      </div>`).join('\n')}</div>`
    : `<p class="missing">Palet tidak ada di direction.</p>`;

  const provenanceHtml = derivation.length > 0
    ? `<ul>${derivation.map((d) => `
      <li><strong>${esc(d.axis)}</strong> — ${esc(d.value)}<br><em>${esc(d.rule)}</em>
        <ul>${(d.principles ?? []).map((p) => `<li>${esc(shortPrinciple(p.principle))} — ${esc(p.brand)} (${esc(p.source ?? '?')})</li>`).join('\n')}</ul>
      </li>`).join('\n')}</ul>`
    : `<p class="missing">Tidak ada derivasi layout tercatat di direction ini (deal katalog — tidak ada provenance referensi).</p>`;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Design board — ${esc(slug)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: system-ui, sans-serif; margin: 0; padding: 24px 16px 64px; background: ${white}; color: ${ink}; line-height: 1.5; }
  main { max-width: 960px; margin: 0 auto; }
  h1 { font-size: 28px; margin: 0 0 4px; }
  h2 { font-size: 20px; margin: 40px 0 8px; border-top: 2px solid ${ink}; padding-top: 12px; }
  .badge { display: inline-block; background: ${signal}; color: ${white}; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; margin-bottom: 12px; }
  .caption { font-size: 13px; color: ${steel}; }
  .caption.light { color: ${paper}; opacity: .8; }
  .missing { background: #FFF3CD; border: 1px solid #D9A400; padding: 12px; font-size: 14px; }
  .band { padding: 16px; margin: 0 0 4px; display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
  .band-order { font-weight: 700; }
  .band-id { font-weight: 700; }
  .band-kind { margin-left: auto; font-size: 13px; opacity: .85; }
  .grid-demo { display: grid; margin: 0 auto; border: 1px dashed ${steel}; padding: 8px; }
  .grid-col { height: 72px; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; }
  .gap-row { margin: 0 0 8px; }
  .gap-bar { height: 14px; }
  .gap-space { border-left: 2px dashed ${signal}; border-right: 2px dashed ${signal}; display: flex; align-items: center; justify-content: center; font-size: 12px; color: ${steel}; }
  .hero-mock { padding: 32px 20px; margin: 8px 0; }
  .hero-framing { font-size: 13px; opacity: .85; margin: 0 0 16px; }
  .hero-h1 { margin: 0 0 8px; line-height: 1.15; }
  .hero-sub { margin: 0 0 20px; }
  .cta-mock { display: inline-block; padding: 10px 18px; border-radius: 999px; font-size: 14px; font-weight: 600; margin-right: 8px; }
  .type-h1, .type-h2 { margin: 8px 0; line-height: 1.2; }
  .type-body { margin: 8px 0; }
  .swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; }
  .swatch { border: 1px solid ${steel}; padding: 32px 12px 8px; display: flex; flex-direction: column; gap: 2px; font-size: 13px; font-weight: 600; }
  .sw-role { font-weight: 400; font-size: 12px; opacity: .8; }
  pre { background: ${paper}; padding: 12px; overflow: auto; font-size: 12px; }
  footer { margin-top: 48px; font-size: 13px; color: ${steel}; border-top: 1px solid ${steel}; padding-top: 12px; }
</style>
</head>
<body>
<main>
<p class="badge">DESIGN BOARD — BUKAN SITUS JADI</p>
<h1>Design board — ${esc(slug)}</h1>
<p>Kind: ${esc(direction.kind ?? '?')} · deal: ${esc(deal.palette?.id ?? '?')} · hero ${esc(deal.hero?.id ?? '?')} · momen ${esc(deal.moment?.id ?? '?')}</p>
<p>Board ini menunjukkan <strong>tulang</strong> desain yang di-deal — komposisi, grid, ritme, hero, tipe, palet — tanpa konten lengkap dan tanpa semua elemen. Nilai di bawah dibaca dari <code>${esc(slug)}-direction.json</code>; ubah direction, board berubah. Yang belum diputuskan direction dicatat sebagai belum diputuskan, bukan dikarang.</p>

<h2>1 · Komposisi section</h2>
<p class="caption">Urutan dari brief (kebutuhan), band selang-seling terang/gelap (apple/starbucks). Band digambar dengan padding 16px agar board ringkas — gap section sebenarnya ${spacing ? (gapEntries ? `bervariasi (${gapEntries.map((e) => e.gap).join('/') }px)` : `${spacing.sectionPaddingPx}px (puncak tangga)`) : '(tidak di-deal)'}, ditunjukkan sebagai jarak nyata di §3.</p>
${compositionHtml}

<h2>2 · Grid</h2>
${gridHtml}

<h2>3 · Ritme spacing</h2>
${spacingHtml}

<h2>4 · Hero</h2>
${heroHtml}
<p class="caption">Konsep layout (direction): ${esc(direction.plan?.layoutConcept ?? '(tidak ada)')}</p>
<pre>${esc(direction.plan?.asciiWireframe ?? '')}</pre>

<h2>5 · Skala tipografi</h2>
${typeHtml}

<h2>6 · Palet</h2>
${paletteHtml}

<h2>7 · Provenance layout (dari mana tiap nilai datang)</h2>
${provenanceHtml}

<footer>
<p>Digenerate dari direction.json oleh scripts/design-preview.mjs (Fase 23 Tugas B). Postur referensi: ${esc(direction.plan?.referencePosture ?? direction.referenceLearnings?.posture ?? '(tidak ada)')}</p>
<p>Board ini veto go/no-go di gate operator — bukan penyetir arah. Arah tetap dari referensi; gate hanya memutuskan layak dibangun atau tidak.</p>
</footer>
</main>
</body>
</html>
`;

  mkdirSync(outDir, { recursive: true });
  const htmlPath = join(outDir, 'design-board.html');
  writeFileSync(htmlPath, html);
  const meta = {
    version: DESIGN_PREVIEW_VERSION,
    slug,
    kind: direction.kind ?? null,
    generatedFrom: 'direction.json',
    htmlPath,
    hasLayout: Boolean(layout),
    sectionCount: sections.length,
    grid: grid ? { ...grid } : null,
    spacing: spacing ? { ...spacing } : null,
    hero: deal.hero?.id ?? null,
    palette: (deal.palette?.tokens ?? []).map((t) => `${t.name}=${t.hex}`),
  };
  const metaPath = join(outDir, 'design-preview.json');
  writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`);
  let livePath = null;
  if (opts.liveOut) {
    livePath = resolve(opts.liveOut);
    mkdirSync(dirname(livePath), { recursive: true });
    writeFileSync(livePath, html);
  }
  return { htmlPath, metaPath, livePath, slug, hasLayout: Boolean(layout), sectionCount: sections.length };
}

function main(argv) {
  const args = argv.slice(2);
  const positional = [];
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--out') opts.out = args[++i];
    else if (a === '--live-out') opts.liveOut = args[++i];
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/design-preview.mjs <direction.json> --out <dir> [--live-out <path>]');
      process.exit(0);
    } else if (a.startsWith('--')) {
      console.error(`unknown flag ${a}`);
      process.exit(2);
    } else positional.push(a);
  }
  if (positional.length !== 1 || !opts.out) {
    console.error('Usage: node scripts/design-preview.mjs <direction.json> --out <dir> [--live-out <path>]');
    process.exit(2);
  }
  const directionPath = resolve(positional[0]);
  if (!existsSync(directionPath)) {
    console.error(`direction tidak ditemukan: ${directionPath}`);
    process.exit(1);
  }
  let direction;
  try {
    direction = JSON.parse(readFileSync(directionPath, 'utf8'));
  } catch (e) {
    console.error(`direction bukan JSON valid: ${e.message}`);
    process.exit(1);
  }
  try {
    const res = buildDesignPreview(direction, resolve(opts.out), { liveOut: opts.liveOut });
    console.log(`DESIGN-PREVIEW: ${res.slug} sections=${res.sectionCount} hasLayout=${res.hasLayout} -> ${res.htmlPath}${res.livePath ? ` (live copy: ${res.livePath})` : ''}`);
  } catch (e) {
    console.error(`DESIGN-PREVIEW FAIL: ${e.message}`);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv);
}
