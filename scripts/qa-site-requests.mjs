/**
 * qa-site-requests.mjs — request-failure classification for the qa-site
 * widths sweep (scripts/qa-site.mjs). Pure Node, no side effects, safe to
 * import from tests.
 */

/**
 * Is this request failure a navigation-cancelled load (NOT a dead asset)?
 *
 * Proof experiment (Pangkas Kalimas, judge ronde 2): the widths sweep's
 * next goto aborts lazy images that started loading in the setViewport →
 * goto gap — measured 21ms from REQ-START to REQ-FAIL (net::ERR_ABORTED),
 * while the SAME files load OK on the reloaded page milliseconds later
 * (REQ-OK for all four gallery images at +67ms). The Q06 gate's intent is
 * "a dead asset" (a file that is missing or broken); an aborted request is
 * a load the harness itself cancelled, not a dead asset, so counting it as
 * MAJOR is a false positive. Genuinely missing files fail fast with
 * ERR_FILE_NOT_FOUND / HTTP 4xx and still fail — this changes nothing for
 * them. Precedent: the v16 clamp-parse fix in qa-unslop (a checker that
 * mismeasures is corrected so it measures what the gate intends, not
 * loosened so the site passes). See test/qa-site.test.mjs.
 */
export function isAbortedRequestFailure(errorText) {
  return errorText === 'net::ERR_ABORTED';
}
