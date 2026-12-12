/**
 * explore.test.mjs — Fase 12 (mode eksplorasi, 12 Des 2026): the
 * explore mode runs iterations back-to-back WITHOUT per-iteration
 * ACC, but only inside hard limits. These are pure-function tests
 * for the two guards that enforce the limits:
 *
 *   explorePick  — only untried, gate-passing scaffolds; lowest
 *                  critique score wins; Fase 14 (I-05): ties break by
 *                  diagnostic score, then AT RANDOM — never by
 *                  position in a scaffold list (the old tie-break
 *                  silently crowned monument on every tie).
 *   exploreStop  — max iterations, all scaffolds tried, a deployed
 *                  regression, or no gate-passing candidate left.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { explorePick, exploreStop } from '../src/compiler/iterate.mjs';

const gateOk = (scaffold, score) => ({ scaffold, gate: { ok: true, reason: 'pass' }, score });
const gateOkDiag = (scaffold, score, diagnostics) => ({ scaffold, gate: { ok: true, reason: 'pass' }, score, diagnostics });
const gateFail = (scaffold) => ({ scaffold, gate: { ok: false, reason: 'structural fail' }, score: Infinity });

test('explorePick: picks the lowest-scoring untried gate-passing scaffold', () => {
  const pick = explorePick('monument', [gateOk('proof-first', 1), gateOk('narrative', 4)]);
  assert.equal(pick.scaffold, 'proof-first');
});

test('explorePick: skips the current scaffold and gate failures', () => {
  const pick = explorePick('monument', [gateOk('monument', 0), gateFail('proof-first'), gateOk('narrative', 4)]);
  assert.equal(pick.scaffold, 'narrative');
});

test('explorePick: ties break by diagnostic score first, then at random — never by scaffold order (I-05)', () => {
  // Same critique score, different diagnostic scores: the candidate with
  // fewer distinct problem kinds wins, even when it is LATER in the old
  // scaffold order (the old tie-break would have crowned monument).
  const pick = explorePick('narrative', [gateOkDiag('proof-first', 1, 3), gateOkDiag('monument', 1, 1)]);
  assert.equal(pick.scaffold, 'monument');
  const pick2 = explorePick('monument', [gateOkDiag('proof-first', 1, 1), gateOkDiag('narrative', 1, 3)]);
  assert.equal(pick2.scaffold, 'proof-first');
  // Fully tied (same score, same diagnostics): the pick is random, so
  // it must be one of the tied candidates — never a deterministic
  // scaffold-order winner. Run it repeatedly: both outcomes must occur
  // (a fixed order would never produce the other one).
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    seen.add(explorePick('narrative', [gateOk('proof-first', 1), gateOk('monument', 1)]).scaffold);
  }
  assert.deepEqual([...seen].sort(), ['monument', 'proof-first'], 'a full tie must resolve randomly, not by scaffold order');
});

test('explorePick: null when nothing new passes the gate', () => {
  assert.equal(explorePick('monument', [gateOk('monument', 1), gateFail('proof-first'), gateFail('narrative')]), null);
  assert.equal(explorePick('monument', []), null);
});

test('exploreStop: max iterations is a hard stop', () => {
  const s = exploreStop({ done: 2, max: 2, triedCount: 2, regressionDeployed: false, noCandidate: false });
  assert.equal(s.stop, true);
  assert.match(s.reason, /batas maks 2 iterasi/);
});

test('exploreStop: all scaffolds tried stops the run', () => {
  const s = exploreStop({ done: 1, max: 5, triedCount: 3, regressionDeployed: false, noCandidate: false });
  assert.equal(s.stop, true);
  assert.match(s.reason, /semua scaffold sudah dicoba/);
});

test('exploreStop: a deployed regression stops the run', () => {
  const s = exploreStop({ done: 1, max: 5, triedCount: 2, regressionDeployed: true, noCandidate: false });
  assert.equal(s.stop, true);
  assert.match(s.reason, /regresi/);
});

test('exploreStop: no gate-passing candidate stops the run', () => {
  const s = exploreStop({ done: 0, max: 5, triedCount: 1, regressionDeployed: false, noCandidate: true });
  assert.equal(s.stop, true);
  assert.match(s.reason, /tidak ada kandidat baru/);
});

test('exploreStop: continues while limits are not hit', () => {
  const s = exploreStop({ done: 0, max: 2, triedCount: 1, regressionDeployed: false, noCandidate: false });
  assert.equal(s.stop, false);
  assert.equal(s.reason, null);
});
