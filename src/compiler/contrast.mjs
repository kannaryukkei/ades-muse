/**
 * contrast.mjs — WCAG relative luminance + contrast ratio (Node stdlib only).
 *
 * Same formula the repo validator uses (scripts/qa-creative-contract-v2.7.mjs):
 * sRGB linearisation c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4,
 * luminance 0.2126R + 0.7152G + 0.0722B, ratio (hi+0.05)/(lo+0.05).
 * Thresholds: normal text >= 4.5:1, large text >= 3:1 (raw, unrounded values).
 */

export function parseHex(hex) {
  const m = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.exec(String(hex).trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

/** Extract the first #hex token from a "name #HEX" / "name #HEX (note)" string. */
export function hexFromLabel(label) {
  const m = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/.exec(String(label ?? ''));
  return m ? `#${m[1]}` : null;
}

function linearize(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance({ r, g, b }) {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/** Raw (unrounded) WCAG contrast ratio between two hex colours, or null. */
export function contrastRatio(hexA, hexB) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b) return null;
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function contrastPasses(ratio, size) {
  if (ratio === null) return false;
  const threshold = String(size ?? '').startsWith('large') ? 3 : 4.5;
  return ratio >= threshold;
}
