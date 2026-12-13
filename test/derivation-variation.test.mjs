/**
 * derivation-variation.test.mjs — tests Fase 28 Pekerja B (13 Des 2026):
 * variasi ritme + kanvas + tipografi — alternatif yang BENAR-BENAR bisa
 * menang, bukan sekadar tercantum.
 *
 * Node stdlib only (node:test, node:assert). Membaca data NYATA (brief
 * Kalimas + Kopi, korpus referensi, pool tambang, benchmark) — brief
 * demo di bawah adalah KLON brief nyata dengan SATU perubahan yang
 * didokumentasikan (bukan brief karangan dari nol): hanya sumbu yang
 * diuji yang boleh berubah; seleksi referensi + sumbu lain harus tetap.
 * Angka-angka skor adalah HASIL RUN, bukan target yang ditulis dulu
 * (lihat docs/qa/derivation-variation.md untuk tabel lengkap + probe).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectReferences, principlesFor } from '../scripts/reference-learnings.mjs';
import { deriveDeal, deriveLayout } from '../scripts/reference-deal.mjs';
import { dealDirection, loadBenchmarkPalettes } from '../scripts/direction.mjs';
import { contrastRatio } from '../src/compiler/contrast.mjs';
import { hexDelta } from '../scripts/qa-direction-shared.mjs';
import { REFLEX_GATES } from '../scripts/qa-hallmark.mjs';
import { extractStyleBlocks } from '../scripts/qa-review-shared.mjs';
import { compareDirectionDeals } from '../scripts/qa-direction-distance.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const readJson = (p) => JSON.parse(readFileSync(join(REPO, p), 'utf8'));
const pool = readJson('data/direction-axes.json');
const index = readJson('data/reference-learnings/index.json');
const brands = readJson('data/reference-learnings/brands.json');
const catalogs = readJson('data/direction-catalogs.json');
const history = readJson('data/direction-history.json');
const benchmarks = loadBenchmarkPalettes(REPO);
const kalimasBrief = readJson('runs/proof-input/brief-confirmed.json');
const kopiBrief = readJson('runs/proof-coffee-input/brief-confirmed.json');
const baselineV1 = readJson('test/fixtures/kalimas-deal-baseline-v1.json');
const baselineV2 = readJson('test/fixtures/kalimas-deal-baseline.json');
const clone = (o) => JSON.parse(JSON.stringify(o));

const OLD_AXES = ['canvas', 'palette', 'palette-gate', 'palette-verification', 'type', 'hero', 'moment', 'layout-composition', 'layout-grid', 'layout-spacing'];

// --- Brief demo: klon Kopi, SATU perubahan per demo -----------------------
// Dense: feeling + "padat dan ringkas ... efisien" (sinyal densitas).
const denseKopi = clone(kopiBrief);
denseKopi.direction.feeling = 'Tenang dan terang seperti pagi di teras rumah — hangat, kayu terang, tanaman hijau; padat dan ringkas, semua info penting dalam satu layar, efisien tanpa jeda yang terbuang.';
denseKopi.business.shortName = 'Kopi Padat';
// Generous: feeling + "lapang dan lega ... bernapas" (sinyal kelapangan).
const generousKopi = clone(kopiBrief);
generousKopi.direction.feeling = 'Tenang dan terang seperti pagi di teras rumah — hangat, kayu terang, tanaman hijau; lapang dan lega, halaman bernapas, tiap section punya jedanya sendiri.';
generousKopi.business.shortName = 'Kopi Lapang';
// Cool: suka netral/sejuk, hindari hangat — kata "hangat" tetap ada di
// colorNotes (di klausul hindari) sehingga gate kehangatan terpenuhi
// sebagaimana tertulis; sisi SUKA tidak mengandung hangat/kayu.
// aestheticRisk dibersihkan dari "kayu terang" agar off-white tidak
// mendapat briefFit 1 dari hue coklat di mitigasi.
const coolKopi = clone(kopiBrief);
coolKopi.direction.colorNotes = 'Suka warna netral dan sejuk: abu, putih; hindari hangat yang kekuningan dan hitam pekat';
coolKopi.direction.feeling = 'Tenang dan terang seperti pagi di teras rumah — sejuk, abu terang, tanaman hijau; halaman terang, bukan gelap muram';
coolKopi.direction.aestheticRisk = 'Kedai kopi mudah jatuh ke klise gelap-industrial (hitam pekat, bata ekspos, neon). Mitigasi: halaman terang, tanaman hijau, foto seduhan sebagai bukti kerja.';
coolKopi.business.shortName = 'Kopi Sejuk';
// Cool tanpa kata "hangat" SAMA SEKALI — batas gate (harus tetap THROW).
const coolNoHangat = clone(coolKopi);
coolNoHangat.direction.colorNotes = 'Suka warna netral dan sejuk: abu, putih; hindari neon dan hitam pekat';
coolNoHangat.business.shortName = 'Kopi Sejuk Tanpa Hangat';
// Pembayaran: brief jasa pembayaran — seleksi memilih squareup pertama
// (konteks payments/fintech), yang menyebut Geist sebagai substitute.
const payBrief = {
  business: { kind: 'jasa pembayaran', name: 'Bayar Kilat', shortName: 'Bayar Kilat' },
  direction: {
    thesis: 'Pembayaran online cepat tanpa ribet — bayar dalam sekejap, langsung terkonfirmasi.',
    feeling: 'Tegas dan bersih, seperti kasir yang rapi — terang, jujur, bisa dicek.',
    colorNotes: 'Suka warna hangat: krem, coklat muda; hindari neon dan hitam pekat',
    aestheticRisk: 'Fintech mudah jatuh ke klise biru-korporat yang dingin. Mitigasi: halaman terang hangat, foto sebagai bukti kerja.',
    loadBearingIdea: 'Bayar dalam sekejap — tanpa antre, tanpa formulir panjang.',
    mustNotDo: 'Jangan marquee.',
    primaryAction: 'Coba bayar sekarang',
    stanceFor: 'Harga di depan, konfirmasi langsung.',
    stanceAgainst: 'Biaya tersembunyi.',
    visitorJob: 'Lihat biaya, lalu bayar.',
  },
  features: { sections: ['hero', 'harga', 'faq', 'lokasi', 'booking', 'footer'] },
  content: { headlines: { 'Layanan & Harga': 'Biaya', 'Pertanyaan Umum': 'Pertanyaan Umum', 'Jam & Lokasi': 'Jam & Lokasi', Booking: 'Bayar' }, h1Lines: ['Bayar dalam sekejap'] },
  services: [{ name: 'Pembayaran online', group: 'pembayaran' }],
  audience: 'pemilik toko online',
};

function derive(brief, kind = 'place', kindText = brief.kind) {
  const sel = selectReferences({ kind, kindText, index, brief });
  const out = deriveDeal({
    brief, selected: sel, principles: principlesFor(sel),
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
    directionAxes: pool, referenceIndex: index,
  });
  const lay = deriveLayout({
    selected: sel, principles: principlesFor(sel), brief,
    brandsData: brands, referenceIndex: index, directionAxes: pool,
  });
  return { sel, out, lay };
}
function entryOf(derivation, axis) {
  return derivation.find((d) => d.axis === axis);
}
function candOf(derivation, axis, id) {
  return (entryOf(derivation, axis)?.candidates ?? []).find((c) => c.id === id);
}
function tokensOf(deal) {
  return Object.fromEntries(deal.palette.tokens.map((t) => [t.name, t.hex]));
}

// R59 ASLI (qa-hallmark.mjs) pada situs sintetis berbentuk persis emisi
// compiler (layoutSpacingCss: section#id{padding:Xpx 0} dalam
// @media (min-width:641px); hero section.hero tanpa id — tidak dihitung
// R59 statis, sama seperti di build nyata).
function r59For(gaps) {
  const ids = ['s1', 's2', 's3', 's4', 's5'];
  const rules = ids.map((id, i) => `section#${id}{padding:${gaps[i % gaps.length]}px 0}`).join('\n');
  const html = `<html><head><style>@media (min-width:641px){\nsection.hero{padding:${gaps[0]}px 0}\n${rules}\n}</style></head><body><section class="hero">h</section>${ids.map((id) => `<section id="${id}">x</section>`).join('')}</body></html>`;
  const site = { html, cssBlocks: extractStyleBlocks(html) };
  return REFLEX_GATES.find((g) => g.id === 'R59').run(site);
}

test('R59 (gate asli): tier 96px GAGAL, tangga compact [120/128] + LY-S3 LOLOS', () => {
  // Kontrol negatif: 96px — nilai section paling umum di korpus (36
  // brand) — tetap ilegal: semua gap sama DAN < 120px.
  const fail96 = r59For([96]);
  assert.equal(fail96.status, 'fail', '96px harus FAIL R59 (bukan alternatif legal)');
  assert.match(fail96.detail, /120px|semua gap/);
  // Tangga compact [120/128]px: bervariasi + semua >= 120px -> PASS.
  const passCompact = r59For([120, 128]);
  assert.equal(passCompact.status, 'pass', `compact [120/128] harus PASS R59, dapat ${JSON.stringify(passCompact)}`);
  assert.match(passCompact.detail, /120\/128/);
  // Kontrol positif: LY-S3 penuh tetap PASS.
  assert.equal(r59For([120, 128, 160]).status, 'pass');
});

test('ritme: brief padat -> tangga compact [120/128] MENANG atas LY-S3 (8 vs 6)', () => {
  const { sel, out, lay } = derive(denseKopi);
  assert.deepEqual(sel.map((s) => s.brand), ['starbucks', 'apple', 'hp'], 'klon padat tidak boleh mengubah seleksi');
  const spacing = entryOf(lay.derivation, 'layout-spacing');
  assert.equal(spacing.choice.winner, 'ritme-ly-s3-compact');
  assert.equal(spacing.choice.tieBreak, null);
  // Compact: briefFit 2 (sinyal dense) + refSupport 0 (terpilih tak
  // membawa 120/128) + corpus 2 (8 brand) = 2*3+0+2+0 = 8.
  assert.deepEqual(candOf(lay.derivation, 'layout-spacing', 'ritme-ly-s3-compact').scores, { briefFit: 2, refSupport: 0, corpusSupport: 2, gateMargin: 0 });
  assert.equal(candOf(lay.derivation, 'layout-spacing', 'ritme-ly-s3-compact').total, 8);
  // LY-S3 penuh: briefFit 0 + standing refSupport 2 + corpus 2 = 6.
  assert.deepEqual(candOf(lay.derivation, 'layout-spacing', 'ritme-ly-s3').scores, { briefFit: 0, refSupport: 2, corpusSupport: 2, gateMargin: 0 });
  assert.equal(candOf(lay.derivation, 'layout-spacing', 'ritme-ly-s3').total, 6);
  // 96/80 tetap dieksklusi (gate tidak dilonggarkan).
  assert.equal(candOf(lay.derivation, 'layout-spacing', 'ritme-96').scores, null);
  assert.match(candOf(lay.derivation, 'layout-spacing', 'ritme-96').excluded, /R59/);
  assert.equal(candOf(lay.derivation, 'layout-spacing', 'ritme-80').scores, null);
  // Deal memakai tangga pemenang: puncak 128 (bukan 160), siklus 120/128.
  assert.equal(lay.layout.spacing.sectionPaddingPx, 128);
  assert.deepEqual(lay.layout.spacing.sectionGapsPx, [120, 128, 120, 128, 120, 128]);
  assert.deepEqual(lay.layout.spacing.scalePx, [8, 16, 24, 48, 120, 128]);
  assert.deepEqual(out.deal.layout.spacing, lay.layout.spacing, 'deriveDeal + deriveLayout satu sumber layout');
  // Dan tangga pemenang itu LOLOS R59 betulan (gate asli, bukan cek manual).
  assert.equal(r59For(lay.layout.spacing.sectionGapsPx).status, 'pass');
});

test('ritme: brief lapang -> LY-S3 penuh menang (briefFit 2, total 12); brief netral -> LY-S3 menang 6 vs compact 2', () => {
  const { lay: layGenerous } = derive(generousKopi);
  const spG = entryOf(layGenerous.derivation, 'layout-spacing');
  assert.equal(spG.choice.winner, 'ritme-ly-s3');
  assert.deepEqual(candOf(layGenerous.derivation, 'layout-spacing', 'ritme-ly-s3').scores, { briefFit: 2, refSupport: 2, corpusSupport: 2, gateMargin: 0 });
  assert.equal(candOf(layGenerous.derivation, 'layout-spacing', 'ritme-ly-s3').total, 12);
  assert.equal(candOf(layGenerous.derivation, 'layout-spacing', 'ritme-ly-s3-compact').total, 2);
  assert.equal(layGenerous.layout.spacing.sectionPaddingPx, 160);
  for (const brief of [kopiBrief, kalimasBrief]) {
    const { lay } = derive(brief);
    const sp = entryOf(lay.derivation, 'layout-spacing');
    assert.equal(sp.choice.winner, 'ritme-ly-s3', 'tanpa sinyal densitas, standing rule LY-S3 menang');
    assert.equal(candOf(lay.derivation, 'layout-spacing', 'ritme-ly-s3-compact').total, 2, 'compact tanpa sinyal densitas tidak pernah menang (total maks 4 < 6)');
    assert.equal(candOf(lay.derivation, 'layout-spacing', 'ritme-ly-s3').total, 6);
  }
});

test('kanvas probe: pita gate-clean itu LEBAR (#DFDFDF–#EBEBEB), bukan satu hex', () => {
  // Tiga gate yang sama dengan buildCanvasCandidates + verifikasi palet:
  // tint R-B <= 4, jarak canvas benchmark >= 20, kontras ground/muted >= 4,5.
  const groundHex = '#211812';
  const mutedHex = '#6E6153';
  const papers = benchmarks.map((bm) => (bm.tokens ?? []).find((t) => /paper|canvas|bg/i.test(t.name))?.hex).filter(Boolean);
  const probe = (hex) => {
    const tint = parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(5, 7), 16);
    const minDelta = Math.min(...papers.map((p) => hexDelta(hex, p)));
    const cm = contrastRatio(mutedHex, hex);
    const cg = contrastRatio(groundHex, hex);
    return { hex, tint, minDelta, contrastMuted: +cm.toFixed(2), contrastGround: +cg.toFixed(2), pass: tint <= 4 && minDelta >= 20 && Math.min(cg, cm) >= 4.5 };
  };
  // Pendaratan netral baru + pendaratan hangat lama: keduanya lolos.
  assert.deepEqual(probe('#E9E9E9'), { hex: '#E9E9E9', tint: 0, minDelta: 27, contrastMuted: 4.95, contrastGround: 14.37, pass: true });
  assert.deepEqual(probe('#E9E9E7'), { hex: '#E9E9E7', tint: 2, minDelta: 29, contrastMuted: 4.94, contrastGround: 14.35, pass: true });
  // Pita itu lebar: ujung gelap + ujung terang juga lolos.
  assert.equal(probe('#DFDFDF').pass, true, '#DFDFDF (tint 0, delta 57) lolos — tapi kontras muted 4,51, mepet');
  assert.equal(probe('#DFDFDF').contrastMuted, 4.51);
  assert.equal(probe('#EBEBEB').pass, true, '#EBEBEB (lebih terang dari #E9E9E7) lolos — klaim "paling terang" Fase 23 salah');
  assert.equal(probe('#EBEBEB').minDelta, 21);
  // Di luar pita: krem gagal tint, nyaris-putih gagal jarak, terlalu gelap gagal kontras.
  assert.equal(probe('#F2E9D9').pass, false, 'krem #F2E9D9 gagal tint');
  assert.equal(probe('#F2E9D9').tint, 25);
  assert.equal(probe('#EFEEEB').pass, false, '#EFEEEB gagal jarak benchmark');
  assert.equal(probe('#EFEEEB').minDelta, 14);
  assert.equal(probe('#EDEBEB').pass, false, '#EDEBEB gagal jarak benchmark (19 < 20)');
  assert.equal(probe('#DCDCD8').pass, false, 'terlalu gelap gagal kontras muted');
});

test('kanvas: brief sejuk -> netral #E9E9E9 MENANG atas off-white hangat (10 vs 4)', () => {
  const { sel, out } = derive(coolKopi);
  assert.deepEqual(sel.map((s) => s.brand), ['starbucks', 'apple', 'hp'], 'klon sejuk tidak boleh mengubah seleksi');
  const canvas = entryOf(out.derivation, 'canvas');
  assert.equal(canvas.choice.winner, 'canvas-neutral-off-white');
  assert.equal(canvas.choice.tieBreak, null);
  // Netral: briefFit 2 (sinyal sejuk) + refSupport 1 (carriers [apple])
  // + corpus 2 (17 brand role canvas terang-netral) = 2*3+1*2+2 = 10.
  assert.deepEqual(candOf(out.derivation, 'canvas', 'canvas-neutral-off-white').scores, { briefFit: 2, refSupport: 1, corpusSupport: 2, gateMargin: 0 });
  assert.equal(candOf(out.derivation, 'canvas', 'canvas-neutral-off-white').total, 10);
  assert.equal(candOf(out.derivation, 'canvas', 'canvas-neutral-off-white').corpusCount, 17);
  // Off-white hangat: briefFit 0 (brief tidak menyukai hangat) + 1 + 2 = 4.
  assert.deepEqual(candOf(out.derivation, 'canvas', 'canvas-warm-off-white').scores, { briefFit: 0, refSupport: 1, corpusSupport: 2, gateMargin: 0 });
  assert.equal(candOf(out.derivation, 'canvas', 'canvas-warm-off-white').total, 4);
  assert.equal(candOf(out.derivation, 'canvas', 'canvas-pure-white').total, 4);
  // Token + palette-gate mengikuti pemenang (bukan clamp buta ke #E9E9E7).
  assert.equal(tokensOf(out.deal).canvas, '#E9E9E9');
  const gate = entryOf(out.derivation, 'palette-gate');
  assert.equal(gate.value, 'canvas #F2E9D9 (tint R-B=25) -> #E9E9E9 (tint R-B=0)');
  assert.match(gate.rule, /PL-G1-neutral/);
  // deriveDeal sendiri sudah menegakkan verifikasi palet (benchmark +
  // kontras) — derive yang sukses = token lolos semua gate keras.
  assert.equal(tokensOf(out.deal).primary, '#27864F', 'hanya kanvas yang berubah dari Kopi (aksen hijau tetap)');
});

test('kanvas: brief hangat/netral -> off-white menang; brief sejuk TANPA kata hangat -> gate kehangatan tetap THROW', () => {
  for (const [brief, offWhite, neutral] of [[kopiBrief, 7, 4], [kalimasBrief, 9, 6]]) {
    const { out } = derive(brief);
    assert.equal(entryOf(out.derivation, 'canvas').choice.winner, 'canvas-warm-off-white');
    assert.equal(candOf(out.derivation, 'canvas', 'canvas-warm-off-white').total, offWhite);
    assert.equal(candOf(out.derivation, 'canvas', 'canvas-neutral-off-white').total, neutral, 'tanpa sinyal sejuk, netral tidak pernah menang (briefFit 0)');
    assert.equal(tokensOf(out.deal).canvas, '#E9E9E7');
  }
  // Batas yang TIDAK diubah Fase 28: kehangatan palet harus didukung
  // brief ATAU prinsip warm cream — brief sejuk yang menghapus kata
  // "hangat" sepenuhnya (dan referensi tanpa prinsip warm cream) tetap
  // THROW, bukan diam-diam jadi netral.
  assert.throws(
    () => derive(coolNoHangat),
    /kehangatan palet tidak didukung/,
    'gate kehangatan tidak dilonggarkan Fase 28',
  );
});

test('tipografi: brief pembayaran (squareup pertama) -> Geist DIEKSKLUSI binary, Manrope menang seri Nunito (Fase 30)', () => {
  const { sel, out } = derive(payBrief, 'service', 'jasa pembayaran');
  assert.deepEqual(sel.map((s) => s.brand), ['squareup', 'mastercard', 'paypal']);
  const type = entryOf(out.derivation, 'type');
  assert.equal(type.choice.winner, 'type-manrope');
  assert.equal(type.choice.tieBreak, 'candidate-order');
  // Geist: corpus terbesar (11 brand) TAPI dieksklusi binary overused-font
  // (probed 14 Des 2026 judge Lensa Timur) — tidak di-skor, seperti Inter.
  assert.equal(candOf(out.derivation, 'type', 'type-geist').scores, null);
  assert.equal(candOf(out.derivation, 'type', 'type-geist').total, null);
  assert.match(candOf(out.derivation, 'type', 'type-geist').excluded, /overused-font/);
  assert.equal(candOf(out.derivation, 'type', 'type-geist').corpusCount, 11);
  assert.deepEqual(candOf(out.derivation, 'type', 'type-geist').carriers, ['squareup']);
  // Manrope/Nunito: carriers hanya korpus (starbucks tidak terpilih) ->
  // refSupport 0 + corpus 1 = 1. Inter tetap dieksklusi.
  assert.equal(candOf(out.derivation, 'type', 'type-manrope').total, 1);
  assert.equal(candOf(out.derivation, 'type', 'type-nunito-sans').total, 1);
  assert.equal(candOf(out.derivation, 'type', 'type-inter').scores, null);
  assert.deepEqual(out.deal.typePairing.display, 'Manrope');
  assert.deepEqual(out.deal.typePairing.text, 'Manrope');
  // Isolasi: hanya tipografi yang berubah — kanvas tetap jejak hangat
  // (brief menyukai hangat), ritme tetap LY-S3 penuh.
  assert.equal(tokensOf(out.deal).canvas, '#E9E9E7');
  assert.equal(out.deal.layout.spacing.sectionPaddingPx, 160);
});

test('tipografi: Kalimas + Kopi tetap Manrope (Geist dieksklusi binary sejak Fase 30)', () => {
  for (const [brief, manrope, geist] of [[kalimasBrief, 3, 2], [kopiBrief, 5, 2]]) {
    const { out } = derive(brief);
    const type = entryOf(out.derivation, 'type');
    assert.equal(type.choice.winner, 'type-manrope');
    assert.equal(type.choice.tieBreak, 'candidate-order', 'seri Manrope vs Nunito tetap diputus urutan kandidat');
    assert.equal(candOf(out.derivation, 'type', 'type-manrope').total, manrope);
    assert.equal(candOf(out.derivation, 'type', 'type-nunito-sans').total, manrope);
    assert.equal(candOf(out.derivation, 'type', 'type-geist').total, null, 'Geist dieksklusi binary overused-font (Fase 30), tidak di-skor');
    assert.deepEqual(out.deal.typePairing.display, 'Manrope');
  }
});

test('Kalimas byte-identik vs baseline v1: deal + value/rule/principles sumbu lama', () => {
  // Via dealDirection (jalur produksi) agar bentuk deal sama dengan v1
  // (deriveDeal mentah tidak membawa kunci dealDirection seperti seed).
  const out = dealDirection({
    input: kalimasBrief, catalogs, history,
    opts: { referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks, directionAxes: pool },
  });
  const derivation = out.referenceDerivedDeal?.derivation ?? [];
  // Deal: semua kunci v1 identik (kunci baru hanya anatomy/motion/density).
  for (const k of Object.keys(baselineV1.deal)) {
    assert.deepEqual(out.deal[k], baselineV1.deal[k], `deal.${k} harus identik vs v1`);
  }
  assert.deepEqual(Object.keys(out.deal).filter((k) => !(k in baselineV1.deal)), ['anatomy', 'motion', 'density']);
  // Derivation: value tiap sumbu lama identik (pemenang Kalimas tidak
  // bergeser). Rule + principles dikunci hanya untuk sumbu milik
  // Pekerja B (canvas/palette-gate/type/layout-spacing) — teks rule
  // hero/momen milik Pekerja A dan boleh berubah di run paralelnya.
  const MINE = new Set(['canvas', 'palette-gate', 'type', 'layout-spacing']);
  for (const ax of OLD_AXES) {
    const n = entryOf(derivation, ax);
    const o = baselineV1.derivation.find((d) => d.axis === ax);
    assert.ok(n && o, `sumbu ${ax} harus ada di kedua sisi`);
    assert.equal(n.value, o.value, `derivation[${ax}].value harus identik vs v1`);
    if (MINE.has(ax)) {
      assert.equal(n.rule, o.rule, `derivation[${ax}].rule harus identik vs v1`);
      assert.deepEqual(n.principles, o.principles, `derivation[${ax}].principles harus identik vs v1`);
    }
  }
  assert.deepEqual(tokensOf(out.deal), { ground: '#211812', band: '#33271F', canvas: '#E9E9E7', primary: '#962C3F', muted: '#6E6153', field: '#FFFFFF' });
  assert.deepEqual(out.deal.typePairing.display, 'Manrope');
});

test('jarak: tiap variasi menggerakkan sumbu jarak vs baseline Kalimas', () => {
  const prev = baselineV2.deal;
  const axisStatus = (newDeal, axis) => compareDirectionDeals(newDeal, prev).axes.find((a) => a.axis === axis)?.status;
  // Tangga compact -> layout.spacing beda (puncak 128 + siklus 120/128).
  const { out: dense } = derive(denseKopi);
  assert.equal(axisStatus(dense.deal, 'layout.spacing'), 'different');
  assert.equal(axisStatus(dense.deal, 'palette.canvas'), 'same', 'ritme saja yang berubah pada klon padat');
  // Kanvas netral -> palette.canvas beda.
  const { out: cool } = derive(coolKopi);
  assert.equal(axisStatus(cool.deal, 'palette.canvas'), 'different');
  assert.equal(axisStatus(cool.deal, 'layout.spacing'), 'same', 'kanvas saja yang berubah pada klon sejuk (vs Kopi: ritme sama)');
  // Fase 30: Geist dieksklusi binary -> brief pembayaran kini Manrope,
  // sama dengan Kalimas. Sumbu tipografi TIDAK lagi bervariasi antar
  // brief (Manrope vs Nunito seri selalu diputus urutan kandidat) —
  // variasi tipe mati sampai kandidat bersih baru masuk pool.
  const { out: pay } = derive(payBrief, 'service', 'jasa pembayaran');
  assert.equal(axisStatus(pay.deal, 'type.display'), 'same');
  assert.equal(axisStatus(pay.deal, 'type.text'), 'same');
  assert.equal(axisStatus(pay.deal, 'palette.canvas'), 'same', 'tipografi saja yang berubah pada brief pembayaran (vs Kalimas: kanvas sama)');
});

test('determinisme: tiga brief demo -> deal + derivation identik bila derive dua kali', () => {
  for (const [brief, kind, kindText] of [[denseKopi, 'place', denseKopi.kind], [coolKopi, 'place', coolKopi.kind], [payBrief, 'service', 'jasa pembayaran']]) {
    const a = derive(brief, kind, kindText);
    const b = derive(brief, kind, kindText);
    assert.deepEqual(a.out.deal, b.out.deal, 'deal harus deterministik');
    assert.deepEqual(a.out.derivation, b.out.derivation, 'derivation harus deterministik');
    assert.deepEqual(a.lay.layout, b.lay.layout, 'layout harus deterministik');
  }
});

test('dealDirection: Kalimas via jalur produksi tetap byte-identik dengan baseline v2 (deal + derivation)', () => {
  // Penjaga re-freeze Fase 28: fixture v2 diperbarui dengan kandidat baru
  // (lihat docs/qa/derivation-variation.md § Re-freeze) — deal + nilai
  // beku tidak berubah; yang berubah hanya entri kandidat/notes baru.
  const out = dealDirection({
    input: kalimasBrief, catalogs, history,
    opts: { referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks, directionAxes: pool },
  });
  assert.deepEqual(out.deal, baselineV2.deal, 'deal Kalimas harus byte-identik dengan baseline v2');
  assert.deepEqual(out.referenceDerivedDeal?.derivation, baselineV2.derivation, 'derivation Kalimas harus byte-identik dengan baseline v2');
});
