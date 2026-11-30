/**
 * Conservative page-identity checks for reference captures.
 * A challenge/interstitial screenshot is not a usable reference inspection.
 */
const BLOCK_MARKERS = [
  /just a moment/i, /checking your browser/i, /verify you are human/i,
  /verify you are not a robot/i, /attention required!?/i, /cloudflare ray id/i,
  /enable javascript and cookies to continue/i, /captcha (?:verification|challenge|required)/i,
];

export function classifyReferencePage({ title = '', bodyText = '', httpStatus = null } = {}) {
  const text = `${title}\n${bodyText}`.slice(0, 5000);
  const marker = BLOCK_MARKERS.find((pattern) => pattern.test(text))
    ?? (/^access denied\b/i.test(title.trim()) ? /^access denied\b/i : null);
  if (marker) return { status: 'blocked', reason: `challenge/interstitial marker detected: ${marker}`, httpStatus };
  if (httpStatus !== null && httpStatus >= 400) return { status: 'http_error', reason: `reference returned HTTP ${httpStatus}`, httpStatus };
  if (!title.trim() && !bodyText.trim()) return { status: 'unverified', reason: 'page title and body text are empty; intended content not established', httpStatus };
  return { status: 'usable', reason: null, httpStatus };
}
