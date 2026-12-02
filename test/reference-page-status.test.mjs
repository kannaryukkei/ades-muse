import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyReferencePage } from '../scripts/reference-page-status.mjs';

test('normal reference page is usable', () => {
  assert.equal(classifyReferencePage({ title: 'String Furniture — Modular Shelving', bodyText: 'Explore modular shelving.', httpStatus: 200 }).status, 'usable');
});
test('Cloudflare challenge is blocked even when HTTP response is 200', () => {
  const result = classifyReferencePage({ title: 'Just a moment...', bodyText: 'Enable JavaScript and cookies to continue. Cloudflare Ray ID: abc', httpStatus: 200 });
  assert.equal(result.status, 'blocked');
  assert.match(result.reason, /challenge\/interstitial/);
});
test('human verification interstitial is blocked', () => {
  assert.equal(classifyReferencePage({ title: 'Furniture', bodyText: 'Please verify you are human.', httpStatus: 200 }).status, 'blocked');
});
test('HTTP errors are distinguished from challenge pages', () => {
  const result = classifyReferencePage({ title: 'Unavailable', bodyText: 'Page could not be found.', httpStatus: 503 });
  assert.equal(result.status, 'http_error');
  assert.match(result.reason, /503/);
});
test('empty documents are not claimed as usable', () => {
  assert.equal(classifyReferencePage({ httpStatus: 200 }).status, 'unverified');
});

test('does not reject ordinary content that merely mentions CAPTCHA', () => {
  assert.equal(classifyReferencePage({
    title: 'Furniture Studio',
    bodyText: 'Our privacy notice explains how CAPTCHA protects the contact form.',
    httpStatus: 200,
  }).status, 'usable');
});
