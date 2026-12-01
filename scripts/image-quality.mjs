/**
 * Raster image quality floor for commercial website assets.
 * Measurements are source pixels vs rendered CSS pixels; a 2x density
 * protects common high-density displays. SVG remains resolution-independent.
 */
export const IMAGE_QUALITY_PROFILES = Object.freeze({
  hero: { minLongEdgePx: 1920, minShortEdgePx: 1080 },
  offer: { minLongEdgePx: 1600, minShortEdgePx: 1200 },
  product: { minLongEdgePx: 1600, minShortEdgePx: 1200 },
  proof: { minLongEdgePx: 1400, minShortEdgePx: 900 },
  context: { minLongEdgePx: 1400, minShortEdgePx: 900 },
  supporting: { minLongEdgePx: 1200, minShortEdgePx: 800 },
});

export const MIN_DISPLAY_DPR = 2;

export function assessImageQuality({
  role,
  naturalWidth,
  naturalHeight,
  displayWidth,
  displayHeight,
  loaded = true,
  isVector = false,
}) {
  const issues = [];
  const profile = IMAGE_QUALITY_PROFILES[role];

  if (!loaded) issues.push('image did not load');
  if (!profile) issues.push(`unknown or missing image role: ${role || '(missing)'}`);

  const sourceWidth = Number(naturalWidth) || 0;
  const sourceHeight = Number(naturalHeight) || 0;
  const renderedWidth = Number(displayWidth) || 0;
  const renderedHeight = Number(displayHeight) || 0;
  const longEdgePx = Math.max(sourceWidth, sourceHeight);
  const shortEdgePx = Math.min(sourceWidth, sourceHeight);
  const densityX = renderedWidth > 0 ? sourceWidth / renderedWidth : 0;
  const densityY = renderedHeight > 0 ? sourceHeight / renderedHeight : 0;

  if (profile && loaded && !isVector) {
    if (longEdgePx < profile.minLongEdgePx) {
      issues.push(`source long edge ${longEdgePx}px is below ${profile.minLongEdgePx}px for ${role}`);
    }
    if (shortEdgePx < profile.minShortEdgePx) {
      issues.push(`source short edge ${shortEdgePx}px is below ${profile.minShortEdgePx}px for ${role}`);
    }
    if (renderedWidth > 0 && densityX < MIN_DISPLAY_DPR) {
      issues.push(`horizontal source density ${densityX.toFixed(2)}x is below ${MIN_DISPLAY_DPR}x at rendered width ${Math.round(renderedWidth)}px`);
    }
    if (renderedHeight > 0 && densityY < MIN_DISPLAY_DPR) {
      issues.push(`vertical source density ${densityY.toFixed(2)}x is below ${MIN_DISPLAY_DPR}x at rendered height ${Math.round(renderedHeight)}px`);
    }
  }

  return {
    pass: issues.length === 0,
    role: role || null,
    sourceWidthPx: sourceWidth,
    sourceHeightPx: sourceHeight,
    longEdgePx,
    shortEdgePx,
    displayWidthPx: Math.round(renderedWidth),
    displayHeightPx: Math.round(renderedHeight),
    densityX: Number(densityX.toFixed(2)),
    densityY: Number(densityY.toFixed(2)),
    vector: Boolean(isVector),
    minimum: profile ? { ...profile, minDisplayDpr: MIN_DISPLAY_DPR } : null,
    issues,
  };
}
