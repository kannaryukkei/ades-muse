/** util.mjs — tiny shared helpers for the ADES compiler (Node stdlib only). */

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, '&#39;');
}

export function wordCount(s) {
  const t = String(s ?? '').trim();
  return t ? t.split(/\s+/).length : 0;
}

/**
 * slugify a section name into the anchor id the compiler generates.
 * "Layanan & Harga" -> "layanan", "Cara Booking" -> "cara", "Jam & Lokasi" -> "jam",
 * "Di Dalam Bengkel" -> "bengkel", "Booking (form)" -> "pesan", "Footer" -> "footer".
 * Generic fallback: lowercase, strip non-alphanumerics, first word.
 */
export function sectionId(name) {
  const n = String(name ?? '').toLowerCase();
  if (/\(form\)/.test(n)) return 'pesan';
  if (/layanan|harga|service|price/.test(n)) return 'layanan';
  if (/cara|langkah|step|how/.test(n)) return 'cara';
  if (/bengkel|galeri|gallery|dalam|workshop/.test(n)) return 'bengkel';
  if (/jam|lokasi|hours|location|alamat/.test(n)) return 'jam';
  if (/footer/.test(n)) return 'footer';
  if (/hero/.test(n)) return 'hero';
  return n.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-')[0] || 'section';
}

export function isHex(s) {
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(String(s ?? '').trim());
}
