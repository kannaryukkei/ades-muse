/**
 * v26-measure.mjs — ADES v2.6 pure measurement helpers.
 *
 * Pure, importable, NO browser, NO side effects. Used by qa-commercial.mjs
 * (Node side: the in-page collector feeds these helpers plain data) and
 * unit-tested in test/measure-v26.test.mjs. The in-page collector in
 * qa-commercial.mjs feeds these helpers plain data; the helpers never
 * touch the DOM.
 *
 * Every helper cites the owner verdict it implements (verdict #19,
 * 2026-12-03: Pangkas Senja v40 scores 9/10 — the hero monument is
 * locked, but the G1 gate failed it 2/1 because the signature and the
 * annotation toggle were both counted per section; and the v2.5 test
 * build showed a pin created out of document order teleporting its
 * section 975px at pin start and leaving a ~750px void at pin end,
 * which the v2.5 gates could not catch — CLS stayed 0 and overflow
 * stayed 0, because the jump is a position:fixed toggle, not layout
 * instability).
 */

/**
 * Median of a list of finite numbers. Null when the list is empty.
 * The pre/post-exit comparison uses medians, not means: one stray
 * sample (a settle frame, a sub-pixel rounding) must not move the
 * comparison, and the median is the value half the samples sit on.
 */
function median(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * The step-to-step jumps in a follower's document-top samples: every
 * consecutive pair whose |absTop change| exceeds the threshold.
 * `samples` is [{ scrollY, absTop }] for ONE follower (the element after
 * a [data-pin] element). Returns [{ index, scrollY, from, to, jumpPx }]
 * where `index` is the index of the LATER sample, `scrollY` its scroll
 * position, `from`/`to` the two document tops, and `jumpPx` the absolute
 * change. An empty list means no step-to-step jump. Pairs with a
 * non-numeric absTop are skipped here (pinContinuityOk fails closed on
 * them instead) — this function reports jumps, it does not judge.
 */
export function pinContinuityJumps(samples, threshold = 2) {
  if (!Array.isArray(samples)) return [];
  const jumps = [];
  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1]?.absTop;
    const curr = samples[i]?.absTop;
    if (typeof prev !== 'number' || typeof curr !== 'number') continue;
    if (!Number.isFinite(prev) || !Number.isFinite(curr)) continue;
    const jump = Math.abs(curr - prev);
    if (jump > threshold) {
      jumps.push({
        index: i,
        scrollY: samples[i]?.scrollY ?? null,
        from: prev,
        to: curr,
        jumpPx: Math.round(jump * 10) / 10,
      });
    }
  }
  return jumps;
}

/**
 * The pre/post-exit comparison for one follower: the median document top
 * of the samples taken BEFORE the pin's entry against the median of the
 * samples taken AFTER the pin's exit. A sample's phase comes from its
 * `state` ('before' | 'pinned' | 'after'), which the qa-commercial
 * collector derives from the pin's own viewport-top samples (the pin
 * holds its top while pinned; the follower samples before the first held
 * step are 'before', after the first un-held step they are 'after').
 * Returns { applicable, preMedian, postMedian, shiftPx, ok }.
 * NOT applicable when either side has no samples — a pin that never
 * exits inside the pass has no post-exit median, and a pin that starts
 * pinned has no pre-entry median; in both cases the comparison cannot
 * run and must not count as a pass or a fail. `ok` is true only when
 * applicable AND the median shift is within the threshold.
 */
export function pinContinuityPrePost(samples, threshold = 2) {
  const none = { applicable: false, preMedian: null, postMedian: null, shiftPx: null, ok: false };
  if (!Array.isArray(samples)) return none;
  const pre = samples
    .filter((s) => s?.state === 'before' && typeof s?.absTop === 'number' && Number.isFinite(s.absTop))
    .map((s) => s.absTop);
  const post = samples
    .filter((s) => s?.state === 'after' && typeof s?.absTop === 'number' && Number.isFinite(s.absTop))
    .map((s) => s.absTop);
  if (pre.length === 0 || post.length === 0) return none;
  const preMedian = median(pre);
  const postMedian = median(post);
  const shiftPx = Math.round(Math.abs(postMedian - preMedian) * 10) / 10;
  return {
    applicable: true,
    preMedian,
    postMedian,
    shiftPx,
    ok: shiftPx <= threshold,
  };
}

/**
 * The phase of each sample in a pin's viewport-top series: 'before'
 * (before the pin's entry), 'pinned' (while the pin holds its top),
 * 'after' (after the pin's exit). `pinSamples` is [{ scrollY, top }]
 * for ONE [data-pin] element — the same series check (18) already
 * collects. The held top is the top value that repeats across >= 100px
 * of scroll (the pinHeld rule, same 1.5px sub-pixel tolerance): entry is
 * the first sample at the held top, exit the first sample after entry
 * that leaves it. A pin that never holds has no pinned range, so every
 * sample is 'before'; a pin that holds to the bottom of the pass never
 * exits, so there is no 'after'. The collector tags each follower sample
 * with its phase so pinContinuityPrePost can compare the pre-entry and
 * post-exit medians.
 */
export function followerStates(pinSamples, tolerance = 1.5) {
  if (!Array.isArray(pinSamples) || pinSamples.length === 0) return [];
  const states = pinSamples.map(() => 'before');
  const groups = new Map();
  for (const s of pinSamples) {
    if (typeof s?.top !== 'number' || typeof s?.scrollY !== 'number') continue;
    if (!Number.isFinite(s.top) || !Number.isFinite(s.scrollY)) continue;
    const key = Math.round(s.top * 10) / 10;
    const g = groups.get(key) ?? { top: key, first: s.scrollY, last: s.scrollY, count: 0 };
    g.count += 1;
    g.last = s.scrollY;
    groups.set(key, g);
  }
  let held = null;
  for (const g of groups.values()) {
    if (g.count >= 2 && g.last - g.first >= 100 && (!held || g.count > held.count)) held = g;
  }
  if (!held) return states;
  const entry = pinSamples.findIndex((s) => typeof s?.top === 'number'
    && Math.abs(s.top - held.top) <= tolerance);
  if (entry === -1) return states;
  let exit = pinSamples.findIndex((s, i) => i > entry && typeof s?.top === 'number'
    && Math.abs(s.top - held.top) > tolerance);
  if (exit === -1) exit = pinSamples.length;
  return pinSamples.map((_, i) => (i < entry ? 'before' : i < exit ? 'pinned' : 'after'));
}

/**
 * True if a pinned section's follower holds its DOCUMENT position across
 * the pin's entry and exit: the follower's absolute top (rect.top +
 * scrollY) must not jump between consecutive scroll steps, and its
 * median position after the pin exits must match its median before the
 * pin entered. `samples` is [{ scrollY, absTop, state? }] for ONE
 * follower. BOTH criteria must hold:
 *   (i) step-to-step: |absTop[i] − absTop[i−1]| <= threshold (default
 *       2px — the playbook §8.6 pin row: "report any jump > 2px as a
 *       failure"; consistent with the pinHeld 1.5px tolerance and the
 *       400px scroll step);
 *   (ii) pre/post: |median(absTop after exit) − median(absTop before
 *       entry)| <= threshold, when both sides exist (see
 *       pinContinuityPrePost — a pin that never exits, or starts pinned,
 *       has no comparison to run, so (ii) does not apply to it).
 * Fail-closed: fewer than 2 samples, a non-numeric absTop/scrollY, or a
 * pin with no follower (no samples at all) returns false. A follower
 * whose document top never moves passes — pinning moves things with
 * transform/fixed, never with layout, so a follower in document order
 * keeps one absTop through the whole pass; a pin created out of document
 * order teleports it (975px at entry, ~750px void at exit on the v2.5
 * test build) and both criteria catch that with ~400x margin.
 * What this does NOT measure: jank inside one 400px step (a jump that
 * appears and disappears between two samples is invisible to a 400px
 * sampler), and a reveal triggered too early (~1600px on the v2.5 build)
 * — that is a ScrollTrigger start-position bug, not a pin-position
 * discontinuity. Both need their own gates.
 */
export function pinContinuityOk(samples, threshold = 2) {
  if (!Array.isArray(samples) || samples.length < 2) return false;
  for (const s of samples) {
    if (typeof s?.scrollY !== 'number' || typeof s?.absTop !== 'number') return false;
    if (!Number.isFinite(s.scrollY) || !Number.isFinite(s.absTop)) return false;
  }
  if (pinContinuityJumps(samples, threshold).length > 0) return false;
  const prePost = pinContinuityPrePost(samples, threshold);
  if (prePost.applicable && !prePost.ok) return false;
  return true;
}
