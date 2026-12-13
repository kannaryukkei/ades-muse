/**
 * hero-moment-forms.test.mjs — tests Fase 28 Pekerja A (13 Des 2026):
 * bentuk hero/momen alternatif NYATA (compiler + guard derivasi).
 *
 * Sebelum Fase 28: kandidat hero memakai id karangan ('hero-split',
 * 'hero-asymmetric-40-60' — bukan framing compiler) dan guard
 * pasca-pilihan MEMAKSA pemenang full-bleed-photo / lightbox-gallery,
 * jadi Kopi eskalasi di check jarak (2/15) karena hero/momen tidak
 * pernah bisa beda. Sekarang: kandidat memakai id framing/form
 * compiler yang nyata, bentuk yang gagal gate DIKELUARKAN (scores
 * null + alasan), dan guard hanya backstop cermin dukungan compiler.
 *
 * Angka skor di bawah adalah HASIL RUN (brief + korpus nyata), bukan
 * target yang ditulis dulu — lihat docs/qa/hero-moment-forms.md.
 * Node stdlib only (node:test, node:assert).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectReferences, principlesFor } from '../scripts/reference-learnings.mjs';
import {
  deriveDeal, briefCopyCue, briefPhotoCue,
  COMPILER_HERO_FRAMINGS, COMPILER_MOMENT_GALLERY_FORMS,
} from '../scripts/reference-deal.mjs';
import { loadBenchmarkPalettes } from '../scripts/direction.mjs';
import { compileContract, HERO_FRAMING_IDS, MOMENT_GALLERY_FORMS, GALLERY_FORMS } from '../src/compiler/compile.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const readJson = (p) => JSON.parse(readFileSync(join(REPO, p), 'utf8'));
const index = readJson('data/reference-learnings/index.json');
const brands = readJson('data/reference-learnings/brands.json');
const catalogs = readJson('data/direction-catalogs.json');
const pool = readJson('data/direction-axes.json');
const benchmarks = loadBenchmarkPalettes(REPO);
const kalimasBrief = readJson('runs/proof-input/brief-confirmed.json');
const kopiBrief = readJson('runs/proof-coffee-input/brief-confirmed.json');
const kalimasContract = readJson('examples/proof-barbershop/visual-contract.json');
const kalimasContent = readJson('examples/proof-barbershop/content.json');
const CLI_OPTS = { resourcesDir: join(REPO, 'data', 'resources'), patternsDir: join(REPO, 'data', 'patterns') };

function derive(brief) {
  const sel = selectReferences({ kind: 'place', kindText: brief.kind, index, brief });
  return deriveDeal({
    brief, selected: sel, principles: principlesFor(sel),
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
    directionAxes: pool, referenceIndex: index,
  });
}
function entryOf(derivation, axis) { return derivation.find((d) => d.axis === axis); }
function candOf(derivation, axis, id) {
  return (entryOf(derivation, axis)?.candidates ?? []).find((c) => c.id === id);
}

test('cermin compiler: daftar framing/momen di reference-deal SAMA dengan compiler', () => {
  // reference-deal murni (tidak mengimpor compiler); cerminnya ditegakkan
  // di sini — bila compiler menambah/menghapus bentuk tanpa memperbarui
  // cermin, test ini gagal (bukan derivasi yang diam-diam salah).
  assert.deepEqual(COMPILER_HERO_FRAMINGS, HERO_FRAMING_IDS,
    'cermin COMPILER_HERO_FRAMINGS harus sama dengan HERO_FRAMINGS compiler');
  assert.deepEqual(COMPILER_MOMENT_GALLERY_FORMS, MOMENT_GALLERY_FORMS,
    'cermin COMPILER_MOMENT_GALLERY_FORMS harus sama dengan MOMENT_GALLERY_FORMS compiler');
  // Tiap momen yang terikat harus punya renderer galeri nyata.
  for (const [moment, form] of Object.entries(MOMENT_GALLERY_FORMS)) {
    assert.ok(GALLERY_FORMS.has(form), `momen ${moment} -> ${form} harus punya renderer di GALLERY_FORMS`);
  }
});

test('briefCopyCue: section cerita = 2; tanpa cue = 0; stanceAgainst tidak dihitung', () => {
  assert.equal(briefCopyCue(kopiBrief), 2, 'Kopi punya section cerita — cerita adalah pembawa');
  assert.equal(briefCopyCue(kalimasBrief), 0, 'Kalimas tanpa section/kata cerita — foto adalah pembawa');
  assert.equal(briefPhotoCue(kopiBrief), 2);
  assert.equal(briefPhotoCue(kalimasBrief), 2);
  // Kata cerita di thesis (sisi suka) dihitung; "tanpa cerita" di
  // stanceAgainst (yang dilawan) TIDAK — itu yang dilawan, bukan dibawa.
  assert.equal(briefCopyCue({ direction: { thesis: 'Kisah di balik dapur kecil kami' } }), 2);
  assert.equal(briefCopyCue({ direction: { stanceAgainst: 'Kopi cepat saji tanpa cerita' } }), 0);
});

test('Kalimas: hero tetap full-bleed-photo (11); immersive seri 11 kalah urutan kandidat; gate mengeksklusi sisanya', () => {
  const { deal, derivation } = derive(kalimasBrief);
  const hero = entryOf(derivation, 'hero');
  assert.equal(hero.choice.winner, 'full-bleed-photo');
  assert.equal(hero.value, 'full-bleed-photo');
  assert.equal(deal.hero.id, 'full-bleed-photo', 'Kalimas TIDAK berubah (build byte-identik)');
  assert.deepEqual(candOf(derivation, 'hero', 'full-bleed-photo').scores, { briefFit: 2, refSupport: 2, corpusSupport: 1, gateMargin: 0 });
  assert.equal(candOf(derivation, 'hero', 'full-bleed-photo').total, 11);
  // immersive-image berbagi keluarga bukti HR-1 yang sama -> seri persis,
  // kalah di tie-break urutan kandidat. Bukan pajangan (skor 11, bukan 0),
  // tapi butuh dimensi bukti baru (kekuatan satu foto hero) untuk menang
  // telak — dicatat jujur di docs/qa/hero-moment-forms.md.
  assert.deepEqual(candOf(derivation, 'hero', 'immersive-image').scores, { briefFit: 2, refSupport: 2, corpusSupport: 1, gateMargin: 0 });
  assert.equal(candOf(derivation, 'hero', 'immersive-image').total, 11);
  assert.equal(hero.choice.tieBreak, 'candidate-order');
  // editorial-asymmetric di-skor (bukan dieksklusi): briefFit 0 (tanpa cue
  // cerita), refSupport 1 (starbucks terpilih ke-2), corpusSupport 2
  // (8 brand split/asymmetric).
  assert.deepEqual(candOf(derivation, 'hero', 'editorial-asymmetric').scores, { briefFit: 0, refSupport: 1, corpusSupport: 2, gateMargin: 0 });
  assert.equal(candOf(derivation, 'hero', 'editorial-asymmetric').total, 4);
  // Gate: text-led gagal HR-1 (foto adalah bukti kerja); monument/
  // evidence signature benchmark; demo/interaction tanpa deklarasi.
  for (const [id, re] of [
    ['text-led', /HR-1/],
    ['monument-wordmark', /Senja/],
    ['evidence-strip', /v16/],
    ['demo-led', /hero\.demo/],
    ['interaction-led', /hero\.interaction/],
  ]) {
    const c = candOf(derivation, 'hero', id);
    assert.equal(c.scores, null, `${id} harus DIKELUARKAN (scores null)`);
    assert.equal(c.total, null);
    assert.match(c.excluded, re, `${id} alasan eksklusi harus menyebut ${re}`);
  }
  // Tidak ada lagi id karangan Fase 27.
  assert.equal(candOf(derivation, 'hero', 'hero-split'), undefined, 'id karangan hero-split harus hilang');
  assert.equal(candOf(derivation, 'hero', 'hero-asymmetric-40-60'), undefined, 'id karangan hero-asymmetric-40-60 harus hilang');
});

test('Kopi: editorial-asymmetric MENANG hero (12 vs 9) — cerita pembawa + starbucks asymmetric', () => {
  const { deal, derivation } = derive(kopiBrief);
  const hero = entryOf(derivation, 'hero');
  // editorial 2*3+2*2+2 = 12 (briefFit copyCue 2 dari section 'cerita';
  // refSupport 2 karena starbucks terpilih pertama membawa asymmetric
  // 40/60; corpusSupport 2 dari 8 brand split/asymmetric).
  assert.equal(hero.choice.winner, 'editorial-asymmetric');
  assert.equal(hero.value, 'editorial-asymmetric');
  assert.equal(deal.hero.id, 'editorial-asymmetric', 'hero Kopi kini BEDA dari Kalimas — sumbu jarak bertambah');
  assert.deepEqual(candOf(derivation, 'hero', 'editorial-asymmetric').scores, { briefFit: 2, refSupport: 2, corpusSupport: 2, gateMargin: 0 });
  assert.equal(candOf(derivation, 'hero', 'editorial-asymmetric').total, 12);
  assert.deepEqual(candOf(derivation, 'hero', 'full-bleed-photo').scores, { briefFit: 2, refSupport: 1, corpusSupport: 1, gateMargin: 0 });
  assert.equal(candOf(derivation, 'hero', 'full-bleed-photo').total, 9);
  assert.equal(candOf(derivation, 'hero', 'immersive-image').total, 9);
  assert.equal(candOf(derivation, 'hero', 'text-led').scores, null, 'text-led tetap gagal HR-1 untuk Kopi (foto seduhan sebagai bukti)');
});

test('momen: lightbox tetap menang Kalimas (11) + Kopi (9); horizontal + feature di-skor 7; scroll/scrollytelling dieksklusi', () => {
  for (const [brief, lightboxTotal] of [[kalimasBrief, 11], [kopiBrief, 9]]) {
    const { deal, derivation } = derive(brief);
    const moment = entryOf(derivation, 'moment');
    assert.equal(moment.choice.winner, 'lightbox-gallery');
    assert.equal(moment.value, 'lightbox-gallery');
    assert.equal(deal.moment.id, 'lightbox-gallery');
    assert.equal(candOf(derivation, 'moment', 'lightbox-gallery').total, lightboxTotal);
    // Alternatif nyata yang DI-SKOR (bukan pajangan skor 0): briefFit 2
    // (galeri 8 foto / foto sebagai bukti), corpusSupport 1 (nike;
    // dji+meta), refSupport 0 (referensi terpilih tidak membawanya).
    for (const id of ['horizontal-gallery', 'feature-gallery']) {
      const c = candOf(derivation, 'moment', id);
      assert.deepEqual(c.scores, { briefFit: 2, refSupport: 0, corpusSupport: 1, gateMargin: 0 }, `${id} harus di-skor, bukan dieksklusi`);
      assert.equal(c.total, 7);
      assert.ok(c.provenance.length > 0, `${id} harus membawa provenance`);
    }
    for (const [id, re] of [['scroll-progress', /v13|chrome|MO-1/], ['scrollytelling-process', /category error|bukan.*galeri/i]]) {
      const c = candOf(derivation, 'moment', id);
      assert.equal(c.scores, null, `${id} harus DIKELUARKAN`);
      assert.match(c.excluded, re);
    }
    // 'gallery-grid' tidak pernah jadi kandidat momen (category error).
    assert.equal(candOf(derivation, 'moment', 'gallery-grid'), undefined);
  }
});

test('winnable: horizontal-gallery menang bila referensi terpilih membawanya (nike)', () => {
  // Seleksi sintetis satu brand NYATA (nike membawa rail horizontal-scroll
  // di layoutPatterns) + pool + korpus — preseden fixture tipis
  // direction-wiring. Horizontal 2*3+2*2+1 = 11 mengalahkan lightbox 7.
  const sel = [{ brand: 'nike', source: 'design-md/nike/DESIGN.md' }];
  const { deal, derivation } = deriveDeal({
    brief: kopiBrief, selected: sel, principles: principlesFor(sel),
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
    directionAxes: pool, referenceIndex: index,
  });
  assert.equal(entryOf(derivation, 'moment').choice.winner, 'horizontal-gallery');
  assert.equal(deal.moment.id, 'horizontal-gallery');
  assert.equal(candOf(derivation, 'moment', 'horizontal-gallery').total, 11);
  assert.equal(candOf(derivation, 'moment', 'lightbox-gallery').total, 7);
});

test('winnable: feature-gallery menang bila referensi terpilih membawanya (dji / meta)', () => {
  for (const brand of ['dji', 'meta']) {
    const sel = [{ brand, source: `design-md/${brand}/DESIGN.md` }];
    const { deal, derivation } = deriveDeal({
      brief: kopiBrief, selected: sel, principles: principlesFor(sel),
      brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
      directionAxes: pool, referenceIndex: index,
    });
    assert.equal(entryOf(derivation, 'moment').choice.winner, 'feature-gallery', `${brand} membawa large/hero gallery`);
    assert.equal(deal.moment.id, 'feature-gallery');
    assert.equal(candOf(derivation, 'moment', 'feature-gallery').total, 11);
    assert.equal(candOf(derivation, 'moment', 'lightbox-gallery').total, 7);
  }
});

test('gate foto: brief tanpa foto -> bentuk foto DIKELUARKAN, text-led satu-satunya yang bisa dirender', () => {
  const noPhoto = JSON.parse(JSON.stringify(kopiBrief));
  noPhoto.assets = { ...noPhoto.assets, photosAvailable: false, photos: 0 };
  const { deal, derivation } = derive(noPhoto);
  for (const id of ['full-bleed-photo', 'editorial-asymmetric', 'immersive-image']) {
    const c = candOf(derivation, 'hero', id);
    assert.equal(c.scores, null, `${id} butuh foto hero — harus DIKELUARKAN`);
    assert.match(c.excluded, /tidak ada foto/);
  }
  // text-led lolos gate (tidak ada foto yang harus memimpin) dan menang
  // sebagai satu-satunya kandidat yang di-skor.
  assert.equal(entryOf(derivation, 'hero').choice.winner, 'text-led');
  assert.equal(deal.hero.id, 'text-led');
  assert.equal(candOf(derivation, 'hero', 'text-led').total, 6);
});

test('compiler: tiap framing hero yang di-skor dirender (penanda bentuk, tanpa TODO di hero)', () => {
  for (const framing of ['full-bleed-photo', 'editorial-asymmetric', 'immersive-image', 'text-led']) {
    const c = JSON.parse(JSON.stringify(kalimasContract));
    c.hero.framing = framing;
    const { html } = compileContract(c, kalimasContent, CLI_OPTS);
    assert.ok(html.includes(`hero-framing-${framing}`), `framing ${framing} harus dirender dengan penandanya`);
    const heroSection = html.split('<section class="hero')[1].split('</section>')[0];
    assert.ok(!heroSection.includes('TODO:'), `framing ${framing} tidak boleh meninggalkan TODO di hero`);
  }
});

test('compiler: tiap bentuk momen dirender lewat binding C-18 (penanda bentuk)', () => {
  const cases = [
    ['lightbox-gallery', ['lightbox gallery', 'class="pswp-link"', 'data-pswp-width=']],
    ['horizontal-gallery', ['horizontal-scroll gallery', 'hscroll-gallery']],
    ['feature-gallery', ['feature-grid gallery', 'grid-column:1/-1', 'class="pswp-link"', 'data-pswp-width=']],
  ];
  for (const [moment, markers] of cases) {
    const c = JSON.parse(JSON.stringify(kalimasContract));
    c.moments = [{ id: moment, name: moment, source: 'reference-deal.mjs' }];
    // galleryForm section DIHAPUS: bentuk galeri hanya datang dari momen
    // yang di-deal (binding C-18), bukan deklarasi section.
    const gal = c.sections.find((s) => s.layoutPattern === 'gallery');
    assert.ok(gal, 'kontrak Kalimas harus punya section gallery');
    delete gal.galleryForm;
    const { html } = compileContract(c, kalimasContent, CLI_OPTS);
    for (const m of markers) {
      assert.ok(html.includes(m), `momen ${moment} harus merender penanda ${m}`);
    }
    const workshop = html.split('<section class="workshop"')[1].split('</section>')[0];
    assert.ok(!workshop.includes('TODO:'), `momen ${moment} tidak boleh meninggalkan TODO di galeri`);
    assert.ok(workshop.includes('<figcaption'), `momen ${moment} harus mempertahankan caption`);
  }
  // feature-grid: TEPAT SATU figure utama yang merentang penuh.
  const c = JSON.parse(JSON.stringify(kalimasContract));
  c.moments = [{ id: 'feature-gallery', name: 'feature-gallery', source: 'reference-deal.mjs' }];
  delete c.sections.find((s) => s.layoutPattern === 'gallery').galleryForm;
  const { html } = compileContract(c, kalimasContent, CLI_OPTS);
  const workshop = html.split('<section class="workshop"')[1].split('</section>')[0];
  assert.equal((workshop.match(/style="grid-column:1\/-1"/g) ?? []).length, 1, 'feature-grid: satu foto utama saja yang merentang');
});

test('compiler: momen feature-gallery bertentangan dengan galleryForm section -> fail-closed; momen tak dikenal -> fail-closed', () => {
  const conflict = JSON.parse(JSON.stringify(kalimasContract));
  conflict.moments = [{ id: 'feature-gallery', name: 'feature-gallery', source: 'reference-deal.mjs' }];
  conflict.sections.find((s) => s.layoutPattern === 'gallery').galleryForm = 'lightbox-grid';
  assert.throws(() => compileContract(conflict, kalimasContent, CLI_OPTS),
    /bertentangan dengan momen "feature-gallery"/,
    'galleryForm section yang bertentangan dengan momen harus gagal build');
  const unknown = JSON.parse(JSON.stringify(kalimasContract));
  unknown.moments = [{ id: 'bukan-momen', name: 'Tidak ada', source: '' }];
  assert.throws(() => compileContract(unknown, kalimasContent, CLI_OPTS),
    /moments "bukan-momen" tidak ada renderer/,
    'momen tanpa binding renderer harus gagal build');
});
