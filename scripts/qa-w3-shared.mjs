#!/usr/bin/env node
/**
 * qa-w3-shared.mjs — modul bersama untuk QA Fase 15 Bagian C (Pekerja 3).
 *
 * Dipakai oleh qa-copy-seo, qa-components, qa-security, qa-runtime dan
 * runner qa-w3. Statik saja (tanpa Playwright): membaca index.html +
 * CSS/JS inline dan tertaut dari direktori situs. Cek yang butuh render
 * dicatat `manual`/`na` dengan alasan, tidak pernah diklaim lolos diam-diam.
 *
 * Aturan penulisan laporan mengikuti kontrak temuan cloudflare
 * (security-audit-skill): tiap finding membawa principal/boundary/bukti
 * yang teramati — di sini diwakili field `evidence`.
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { existsSync } from 'node:fs';

export function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

export function visibleText(html) {
  return stripTags(html);
}

/** Baca situs: html + semua CSS (inline + file tertaut) + semua JS inline. */
export async function loadSite(dir) {
  const htmlPath = join(dir, 'index.html');
  const html = await readFile(htmlPath, 'utf8');
  let css = '';
  let js = '';
  const styleBlocks = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  css += styleBlocks.join('\n');
  for (const m of html.matchAll(/<link[^>]*href=["']([^"']+\.css[^"']*)["'][^>]*>/gi)) {
    const p = join(dir, m[1].split(/[?#]/)[0]);
    if (existsSync(p)) css += '\n' + await readFile(p, 'utf8');
  }
  for (const m of html.matchAll(/<script[^>]*src=["']([^"']+)["'][^>]*>/gi)) {
    const rel = m[1].split(/[?#]/)[0];
    // Kode vendor (gsap/lenis/three/photoswipe) BUKAN kode ADES — jangan
    // dinilai sebagai motion/copy ADES (false positive: ease di gsap.min.js).
    if (/(^|\/)vendor\//.test(rel)) continue;
    const p = join(dir, rel);
    if (existsSync(p) && extname(p) === '.js') js += '\n' + await readFile(p, 'utf8');
  }
  js += '\n' + [...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const files = existsSync(dir) ? await readdir(dir, { recursive: true }).catch(() => []) : [];
  // markup = HTML tanpa <style>/<script> — pemindaian tag (a/button/h1/svg/
  // class) TIDAK BOLEH membaca isi CSS/JS (komentar CSS bisa berisi "<a …"
  // yang menipu regex tag — false positive CP01/CP02 di roda-pagi).
  const markup = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ');
  return { dir, html, markup, css, js, text: visibleText(html), files: files.map(String) };
}

export function check(id, source, status, detail, evidence = null) {
  return { id, source, status, detail, evidence };
}

export function countByStatus(checks) {
  const out = { pass: 0, fail: 0, warn: 0, manual: 0, na: 0 };
  for (const c of checks) if (out[c.status] !== undefined) out[c.status]++;
  return out;
}

export async function writeReport(siteDir, name, title, checks) {
  const counts = countByStatus(checks);
  const verdict = counts.fail > 0 ? 'FAIL' : 'PASS';
  const report = { tool: name, title, verdict, counts, checks, generatedAt: new Date().toISOString() };
  const qaDir = join(siteDir, 'qa');
  await mkdir(qaDir, { recursive: true });
  await writeFile(join(qaDir, `${name}.json`), JSON.stringify(report, null, 2) + '\n', 'utf8');
  const line = `${title}: ${verdict} — ${counts.pass} pass · ${counts.fail} fail · ${counts.warn} warn · ${counts.manual} manual · ${counts.na} na`;
  console.log(line);
  for (const c of checks.filter((c) => c.status === 'fail' || c.status === 'warn')) {
    console.log(`  ${c.status.toUpperCase()} ${c.id} (${c.source}): ${c.detail}`);
  }
  return counts.fail > 0 ? 1 : 0;
}

/** Baris ke-n (1-based) tempat pola pertama cocok di teks, atau null. */
export function lineOf(text, re) {
  const m = re.exec(text);
  if (!m) return null;
  return text.slice(0, m.index).split('\n').length;
}

export function words(s) {
  return s.split(/\s+/).filter(Boolean);
}
