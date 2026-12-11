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
 * The id is ALWAYS the full slug of the section name — "Layanan & Harga" ->
 * "layanan-harga", "Galeri Hasil Potongan" -> "galeri-hasil-potongan",
 * "Di dalam kursi" -> "di-dalam-kursi" — so a nav href or CTA destination
 * can be derived from the contract alone, with no per-site mapping table.
 * (Fase 6B: the old sectionId() hardcoded the Roda Pagi mapping —
 * "galeri" -> "bengkel", "cara" for "Cara Booking" — so Arunika's
 * "#galeri" / "#testimoni" anchors never matched the scaffold's ids.
 * That mapping is gone.)
 *
 * Two explicit exceptions, both declared in the contract, not in a table:
 * - a section whose name carries the "(form)" marker is the booking form
 *   and takes the anchor "pesan" (the hero CTA destination in the Roda
 *   Pagi / Pangkas Senja contracts). A form section WITHOUT the marker
 *   ("Booking Kursi Kamu") slugs normally ("booking-kursi-kamu") and the
 *   contract's own CTA destination must name that slug.
 * - a section named "Footer" (layoutPattern single-column) takes "footer".
 *
 * Accepts a section object ({ name, layoutPattern }) or a bare name
 * string (the structural validator calls it with strings).
 */
export function sectionId(nameOrSection, formId = 'pesan') {
  const section = typeof nameOrSection === 'object' && nameOrSection !== null ? nameOrSection : null;
  const name = String(section?.name ?? nameOrSection ?? '');
  const n = name.toLowerCase();
  const layout = section?.layoutPattern ?? '';
  // The "(form)" marker in the NAME is the contract's explicit way of
  // saying "this is the booking form; its anchor is #pesan" (Roda Pagi /
  // Pangkas Senja). A form section WITHOUT the marker slugs normally.
  if (/\(form\)/.test(n)) return formId;
  if (layout === 'hero' || n === 'hero') return 'hero';
  if (/footer/.test(n)) return 'footer';
  return n.replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
}

export function isHex(s) {
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(String(s ?? '').trim());
}
