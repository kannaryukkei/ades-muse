import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveStack, loadDecisions, deriveFeatures, evalCondition } from '../scripts/stack-resolve.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABLE = loadDecisions();
const PILOT1 = JSON.parse(readFileSync(path.join(REPO_ROOT, 'examples/ades-landing-page/brief.json'), 'utf8'));

function moduleOn(manifest, name) {
  return manifest.modules.find((m) => m.module === name)?.on;
}

function moduleRow(manifest, name) {
  return manifest.modules.find((m) => m.module === name);
}

// Brief barbershop minimal: tanpa galeri, tanpa 3D, tanpa pin.
const BARBER_BRIEF = {
  business: { name: 'Barbershop Rapi Jaya', kind: 'Barbershop', city: 'Surabaya', address: 'Jl. Raya Nginden No. 12' },
  services: [
    { name: 'Potong rambut', priceIdr: 35000 },
    { name: 'Cukur jenggot', priceIdr: 20000 },
  ],
  content: {
    h1Lines: ['Potong rapi.', 'Harga jelas.'],
    primaryCtaLabel: 'Chat WhatsApp untuk booking',
    faq: [{ q: 'Apakah bisa booking?', a: 'Ya, lewat WhatsApp.' }],
    headlines: { Layanan: 'Layanan kami.', Harga: 'Harga jelas.', FAQ: 'Yang perlu kamu tahu.' },
  },
  hours: { openHour: 9, closeHour: 21 },
  imagery: [{ localFile: 'assets/hero.jpg', role: 'hero', kind: 'photo' }],
  features: { booking: true },
};

test('stack: tabel keputusan valid — 25 inti + 20 modul kondisional + 28 repo TIDAK dipakai', () => {
  assert.equal(TABLE.core.length, 25);
  assert.equal(TABLE.decisions.length, 20);
  assert.equal(TABLE.excluded.length, 28);
  assert.equal(TABLE.core.length + TABLE.decisions.length + TABLE.excluded.length, 73);
  const names = [...TABLE.core.map((r) => r.module), ...TABLE.decisions.map((r) => r.module), ...TABLE.excluded.map((r) => r.module)];
  assert.equal(new Set(names).size, 73, 'tiap repo muncul tepat satu kali (kategori eksklusif audit Fase 20)');
  for (const row of [...TABLE.core, ...TABLE.decisions]) {
    assert.ok(row.reason && row.reason.length > 10, `${row.module} butuh alasan`);
    assert.ok(row.source, `${row.module} butuh sumber (repo + aturan)`);
  }
});

test('stack: brief Pilot 1 -> manifest yang benar (inti 25 nyala, 15 kondisional nyala, 5 mati, total 40)', () => {
  const m = resolveStack(PILOT1, TABLE);
  assert.equal(m.counts.core, 25);
  assert.equal(m.core.length, 25);
  assert.equal(m.counts.modulesOn, 15);
  assert.equal(m.counts.modulesOff, 5);
  assert.equal(m.counts.excluded, 28);
  assert.equal(m.counts.totalOn, 40);
  // Nyala: galeri -> photoswipe; 3D di signatureElement -> threejs + gsap;
  // marquee ada -> magic-ui; harga ada -> hyperui + gstack; palette ada -> penpot.
  for (const name of ['photoswipe', 'threejs', 'gsap', 'magic-ui', 'hyperui', 'flowbite', 'radix-primitives', 'lenis', 'penpot', 'storybook', 'onlook', 'gstack', 'emilkowalski-skills', 'skill-creator', 'find-skills']) {
    assert.equal(moduleOn(m, name), true, `${name} harus nyala untuk Pilot 1`);
  }
  // Mati: pin di-veto eksplisit ("scroll tidak boleh ditahan pin") -> scrolltrigger mati;
  // tanpa referensi brand -> awesome-design-md mati; tanpa referensi -> firecrawl + screenshot-to-code mati;
  // sumber bukan PDF -> pdf mati.
  for (const name of ['scrolltrigger', 'awesome-design-md', 'firecrawl', 'screenshot-to-code', 'pdf']) {
    assert.equal(moduleOn(m, name), false, `${name} harus mati untuk Pilot 1`);
  }
  // Tiap baris modul membawa alasan + aturan.
  for (const row of m.modules) {
    assert.ok(row.reason, `${row.module} butuh reason`);
    assert.ok(row.rule, `${row.module} butuh rule`);
  }
  // 28 repo TIDAK dipakai tercatat di off dengan alasan audit.
  assert.ok(m.off.some((o) => o.module === 'tailwindcss'));
  assert.ok(m.off.some((o) => o.module === 'daisyui'));
  assert.ok(m.off.some((o) => o.module === 'ai-seo'));
});

test('stack: brief barbershop tanpa galeri -> photoswipe mati', () => {
  const m = resolveStack(BARBER_BRIEF, TABLE);
  assert.equal(moduleOn(m, 'photoswipe'), false);
  assert.equal(m.features.hasGallery, false);
  // Inti tetap nyala; modul yang kondisinya terpenuhi tetap nyala.
  assert.equal(m.counts.core, 25);
  assert.equal(moduleOn(m, 'hyperui'), true); // ada harga
  assert.equal(moduleOn(m, 'radix-primitives'), true); // ada FAQ + form booking
  assert.equal(moduleOn(m, 'flowbite'), false); // tanpa imagery proof
  assert.equal(moduleOn(m, 'magic-ui'), false); // tanpa marquee
});

test('stack: brief barbershop tanpa 3D -> threejs mati (dan gsap mati bila tanpa gerak)', () => {
  const m = resolveStack(BARBER_BRIEF, TABLE);
  assert.equal(moduleOn(m, 'threejs'), false);
  assert.equal(m.features.has3d, false);
  assert.equal(moduleOn(m, 'gsap'), false);
  // Kebalikannya: brief yang meminta 3D menyalakan threejs + gsap.
  const with3d = {
    ...BARBER_BRIEF,
    direction: { signatureElement: 'Adegan 3D three.js: gunting berputar pelan di hero.' },
    features: { booking: true, wants3d: true },
  };
  const m2 = resolveStack(with3d, TABLE);
  assert.equal(moduleOn(m2, 'threejs'), true);
  assert.equal(moduleOn(m2, 'gsap'), true);
});

test('stack: pin yang diminta menyalakan scrolltrigger; pin yang di-veto mematikannya', () => {
  const wantsPin = {
    ...BARBER_BRIEF,
    direction: { signatureElement: 'Scrollytelling dengan panel pin saat menampilkan langkah perawatan.' },
  };
  assert.equal(moduleOn(resolveStack(wantsPin, TABLE), 'scrolltrigger'), true);
  const vetoed = {
    ...BARBER_BRIEF,
    direction: { hardestConstraint: 'Scroll tidak boleh ditahan pin; halaman harus ringan.' },
  };
  assert.equal(moduleOn(resolveStack(vetoed, TABLE), 'scrolltrigger'), false);
});

test('stack: brief kosong -> inti tetap nyala, semua modul kondisional mati (gagal tertutup)', () => {
  const m = resolveStack({}, TABLE);
  assert.equal(m.counts.core, 25);
  assert.equal(m.counts.modulesOn, 0);
  assert.equal(m.counts.modulesOff, 20);
  assert.equal(m.counts.totalOn, 25);
});

test('stack: deterministik — brief yang sama selalu menghasilkan manifest yang sama', () => {
  const a = resolveStack(PILOT1, TABLE);
  const b = resolveStack(PILOT1, TABLE);
  assert.deepEqual(a, b);
  const c = resolveStack(BARBER_BRIEF, TABLE);
  const d = resolveStack(BARBER_BRIEF, TABLE);
  assert.deepEqual(c, d);
  assert.notEqual(a.briefFingerprint, c.briefFingerprint);
});

test('stack: evalCondition — all/any/not/unknown gagal tertutup', () => {
  const f = { a: true, b: false };
  assert.equal(evalCondition({ type: 'always' }, f), true);
  assert.equal(evalCondition({ field: 'a', op: 'isTrue' }, f), true);
  assert.equal(evalCondition({ field: 'b', op: 'isTrue' }, f), false);
  assert.equal(evalCondition({ all: [{ field: 'a', op: 'isTrue' }, { not: { field: 'b', op: 'isTrue' } }] }, f), true);
  assert.equal(evalCondition({ any: [{ field: 'b', op: 'isTrue' }, { field: 'a', op: 'isTrue' }] }, f), true);
  assert.equal(evalCondition({ field: 'tidakAda', op: 'isTrue' }, f), false);
  assert.equal(evalCondition({ field: 'a', op: 'operatorAsing' }, f), false);
  assert.equal(evalCondition(null, f), false);
});

test('stack: deriveFeatures membaca sinyal parser (features.*) dan teks direction', () => {
  const f = deriveFeatures({ features: { wants3d: true, booking: true }, content: { primaryCtaLabel: 'Lihat harga' } });
  assert.equal(f.has3d, true);
  assert.equal(f.hasForm, true);
  const g = deriveFeatures({ direction: { signatureElement: 'adegan 3D WebGL' }, services: [{ name: 'X', priceIdr: 1000 }] });
  assert.equal(g.has3d, true);
  assert.equal(g.hasPricing, true);
});
