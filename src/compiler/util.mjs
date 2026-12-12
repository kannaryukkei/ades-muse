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
 * That mapping is gone. Fase 14 (F42): the last two exceptions are
 * gone too — the "(form)" marker no longer maps to "pesan", and
 * "Footer" no longer maps to "footer" specially; both slug normally
 * via the generic rule below ("Footer" -> "footer" naturally).
 * A form anchor comes from an explicit field instead: a section may
 * declare `anchor` (e.g. a form section declaring anchor "pesan"),
 * or the contract's CTA destination names the slug. Nothing is
 * inferred from a name marker or a layoutPattern any more — a form
 * section without an explicit anchor slugs from its name like any
 * other section.)
 *
 * Accepts a section object ({ name, layoutPattern, anchor? }) or a
 * bare name string (the structural validator calls it with strings).
 */
export function sectionId(nameOrSection) {
  const section = typeof nameOrSection === 'object' && nameOrSection !== null ? nameOrSection : null;
  const name = String(section?.name ?? nameOrSection ?? '');
  const n = name.toLowerCase();
  const layout = section?.layoutPattern ?? '';
  // Fase 14 F42: an explicit `anchor` field on the section wins.
  if (typeof section?.anchor === 'string' && section.anchor.trim() !== '') {
    return String(section.anchor).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
  }
  if (layout === 'hero' || n === 'hero') return 'hero';
  return n.replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
}

export function isHex(s) {
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(String(s ?? '').trim());
}
