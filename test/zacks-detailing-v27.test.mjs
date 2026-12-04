import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT = join(HERE, '..', 'projects', 'zacks-detailing-v27');
const HTML = readFileSync(join(PROJECT, 'index.html'), 'utf8');
const CONTRACT = JSON.parse(readFileSync(join(PROJECT, 'visual-contract.json'), 'utf8'));

test('Zacks v2.7 page follows the approved Visual Contract and uses its declared local artwork', () => {
  assert.equal(CONTRACT.schemaVersion, 2.7);
  assert.equal(CONTRACT.operatorApproval.version, 'Visual Contract v2.7 — approved for implementation');
  assert.equal(CONTRACT.motion.mode, 'none');
  assert.equal(CONTRACT.motion.library, 'none');
  assert.equal(CONTRACT.motion.patterns.length, 0);
  assert.equal(CONTRACT.hero.handoff.kind, 'static-proof');
  assert.equal(CONTRACT.hero.visualAssetPath, 'assets/zacks-motorcycle-blueprint.svg');
  assert.deepEqual(CONTRACT.hero.h1Lines, ['DETAILING MOTOR.', 'DI TEMPATMU.']);
  for (const line of CONTRACT.hero.h1Lines) assert.ok(HTML.includes(line));
  assert.ok(HTML.includes(CONTRACT.hero.primaryCTA.label));
  assert.ok(HTML.includes(CONTRACT.hero.evidence));
  assert.ok(HTML.includes(CONTRACT.hero.liveStatus));
  assert.ok(HTML.includes('class="hero-proof-strip" data-static-handoff'));
  assert.ok(HTML.includes('class="hero-status hero-kicker hero-badge"'));
  assert.ok(HTML.includes('class="hero-rule"'));
  for (const asset of CONTRACT.imagery) {
    assert.ok(existsSync(join(PROJECT, asset.localFile)), 'missing local artwork: ' + asset.localFile);
    assert.match(readFileSync(join(PROJECT, asset.localFile), 'utf8'), /^<svg\b/);
  }
});

test('Zacks v2.7 preserves the approved package and service-area scope without invented commercial facts', () => {
  assert.ok(HTML.includes('Motor Express'));
  assert.ok(HTML.includes('Motor Signature'));
  assert.ok(HTML.includes('Surabaya'));
  assert.ok(HTML.includes('Sidoarjo'));
  assert.ok(HTML.includes('Gresik'));
  assert.doesNotMatch(HTML, /Rp\s?[0-9]|WhatsApp|wa\.me|rating [0-9]|testimonial|testimoni/i);
  assert.match(HTML, /rincian.*belum diverifikasi/i);
  assert.match(HTML, /Cakupan per kecamatan.*belum diverifikasi/i);
  assert.match(HTML, /Bukan foto motor pelanggan/i);
});

test('Zacks v2.7 local briefing has honest validation and no send, storage, or booking endpoint', () => {
  assert.match(HTML, /<form class="briefing-form" id="briefing-form" novalidate>/);
  assert.match(HTML, /id="briefing-errors" role="alert"/);
  assert.match(HTML, /id="local-preview" role="status"/);
  assert.match(HTML, /PREVIEW LOKAL — BELUM TERKIRIM/);
  assert.match(HTML, /event\.preventDefault\(\)/);
  assert.doesNotMatch(HTML, /<form[^>]+action=/i);
  assert.doesNotMatch(HTML, /\b(fetch|XMLHttpRequest|sendBeacon)\s*\(/);
  assert.doesNotMatch(HTML, /localStorage|sessionStorage|indexedDB/i);
  assert.doesNotMatch(HTML, /<input[^>]+type="(tel|email|password)"/i);
});

test('Zacks v2.7 gallery, FAQ, navigation and motion declarations match the contract', () => {
  assert.equal((HTML.match(/class="gallery-figure"/g) || []).length, CONTRACT.proof.galleryMin);
  assert.equal((HTML.match(/class="faq-item"/g) || []).length, CONTRACT.proof.faqMin);
  assert.ok(HTML.includes('Cara memulai dengan konteks yang jelas.'));
  assert.ok(HTML.includes('class="process-badge"'));
  assert.ok(HTML.includes('class="area-badge"'));
  assert.ok(HTML.includes('class="faq-footnote"'));
  const ids = new Set([...HTML.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of HTML.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), 'broken anchor target #' + id);
  assert.doesNotMatch(HTML, /https?:\/\//i);
  assert.doesNotMatch(HTML, /@keyframes\b/i);
  const motionDeclarations = [...HTML.matchAll(/\b(animation|transition)\s*:\s*([^;{}]+)/gi)];
  assert.ok(motionDeclarations.every(([, property, value]) => value.trim() === 'none' || value.trim() === 'none !important'),
    'unexpected motion declaration: ' + motionDeclarations.map(([, property, value]) => property + ': ' + value.trim()).join('; '));
  const motionDeclarations = [...HTML.matchAll(/\\b(animation|transition)\\s*:\\s*([^;{}]+)/gi)];
  assert.ok(motionDeclarations.every(([, property, value]) => value.trim() === 'none' || value.trim() === 'none !important'),
    'unexpected motion declaration: ' + motionDeclarations.map(([, property, value]) => property + ': ' + value.trim()).join('; '));
  assert.match(HTML, /@media \(prefers-reduced-motion: reduce\)/);
});
