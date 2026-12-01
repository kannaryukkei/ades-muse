import test from 'node:test';
import assert from 'node:assert/strict';
import { assessImageQuality, IMAGE_QUALITY_PROFILES, MIN_DISPLAY_DPR } from '../scripts/image-quality.mjs';

test('hero image passes when source dimensions and rendered density meet the quality floor', () => {
  const result = assessImageQuality({
    role: 'hero',
    naturalWidth: 2400,
    naturalHeight: 1350,
    displayWidth: 1100,
    displayHeight: 620,
  });
  assert.equal(result.pass, true, result.issues.join('; '));
  assert.equal(result.densityX >= 2, true);
  assert.equal(result.densityY >= 2, true);
});

test('hero image fails when the source is too small even if the CSS box is small', () => {
  const result = assessImageQuality({
    role: 'hero',
    naturalWidth: 1024,
    naturalHeight: 768,
    displayWidth: 400,
    displayHeight: 300,
  });
  assert.equal(result.pass, false);
  assert.ok(result.issues.some((issue) => issue.includes('source long edge')));
  assert.ok(result.issues.some((issue) => issue.includes('source short edge')));
});

test('product image fails when it is stretched beyond 2x source density', () => {
  const result = assessImageQuality({
    role: 'product',
    naturalWidth: 1600,
    naturalHeight: 1200,
    displayWidth: 900,
    displayHeight: 675,
  });
  assert.equal(result.pass, false);
  assert.ok(result.issues.some((issue) => issue.includes('horizontal source density')));
  assert.ok(result.issues.some((issue) => issue.includes('vertical source density')));
});

test('portrait product assets use long-edge and short-edge checks independent of orientation', () => {
  const result = assessImageQuality({
    role: 'product',
    naturalWidth: 1200,
    naturalHeight: 1600,
    displayWidth: 500,
    displayHeight: 660,
  });
  assert.equal(result.pass, true, result.issues.join('; '));
});

test('SVG/vector assets are exempt from raster pixel floors', () => {
  const result = assessImageQuality({
    role: 'hero',
    naturalWidth: 900,
    naturalHeight: 620,
    displayWidth: 1200,
    displayHeight: 820,
    isVector: true,
  });
  assert.equal(result.pass, true, result.issues.join('; '));
  assert.equal(result.vector, true);
});

test('meaningful raster roles have explicit minimums and the standard DPR is 2x', () => {
  assert.deepEqual(IMAGE_QUALITY_PROFILES.hero, { minLongEdgePx: 1920, minShortEdgePx: 1080 });
  assert.deepEqual(IMAGE_QUALITY_PROFILES.product, { minLongEdgePx: 1600, minShortEdgePx: 1200 });
  assert.equal(MIN_DISPLAY_DPR, 2);
});

test('unknown or missing image roles do not silently pass', () => {
  const result = assessImageQuality({
    role: null,
    naturalWidth: 2400,
    naturalHeight: 1350,
    displayWidth: 400,
    displayHeight: 225,
  });
  assert.equal(result.pass, false);
  assert.ok(result.issues.some((issue) => issue.includes('unknown or missing image role')));
});
