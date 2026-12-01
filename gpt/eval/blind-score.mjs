#!/usr/bin/env node
/**
 * blind-score.mjs — Roda Pagi A/B blind scoring runner.
 *
 * Usage: node blind-score.mjs <roda-pagi-A.html> <roda-pagi-B.html> [run-dir]
 *   - Shuffles the two files into build-1 / build-2 (the mapping is sealed
 *     in <run-dir>/.sealed/key.json and is NEVER printed — do not open it
 *     until both score sheets are filled).
 *   - Runs the rendered QA (scripts/qa-site.mjs --closed-day minggu) +
 *     the keyboard/fact checks (roda-pagi-checks.mjs) on each build.
 *     The frozen Sunday-patched copy (qa-site-roda-pagi.mjs) was purged
 *     2026-12-02 after its two fixes (--closed-day + Indonesian
 *     confirmation ids) were ported into scripts/qa-site.mjs.
 *   - Writes <run-dir>/SCORE-SHEET.md: the measured evidence per build plus
 *     the blank 10-dimension rubric (docs/what-ten-looks-like.md weights).
 *     Fill the rubric BLIND, then unblind (open .sealed/key.json), then
 *     apply the win rules from gpt/AB-TEST-GPT.md. The owner's verdict
 *     outweighs the scores.
 *
 * The two input files are the ones Aman brings back from ChatGPT (arm A =
 * GPT alone, arm B = GPT + ADES pack). This script does not know which is
 * which after the shuffle — that is the point.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const [fileA, fileB, runDirArg] = process.argv.slice(2);
if (!fileA || !fileB || !existsSync(fileA) || !existsSync(fileB)) {
  console.error('Usage: node blind-score.mjs <roda-pagi-A.html> <roda-pagi-B.html> [run-dir]');
  process.exit(2);
}
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const runDir = resolve(runDirArg || join(__dirname, 'runs', stamp));
const sealedDir = join(runDir, '.sealed');
mkdirSync(sealedDir, { recursive: true });

// Shuffle: the mapping is sealed, never printed.
const swap = randomInt(2) === 1;
const build1Src = swap ? fileB : fileA;
const build2Src = swap ? fileA : fileB;
const build1Dir = join(runDir, 'build-1');
const build2Dir = join(runDir, 'build-2');
mkdirSync(build1Dir, { recursive: true });
mkdirSync(build2Dir, { recursive: true });
copyFileSync(resolve(build1Src), join(build1Dir, 'index.html'));
copyFileSync(resolve(build2Src), join(build2Dir, 'index.html'));
writeFileSync(join(sealedDir, 'key.json'), JSON.stringify({
  note: 'DO NOT OPEN until both builds are scored blind on SCORE-SHEET.md.',
  build1: resolve(build1Src), build2: resolve(build2Src), swapped: swap,
}, null, 2));
writeFileSync(join(sealedDir, 'README'), 'SEALED — do not open key.json until scoring is done.\n');

function run(script, dir, label, extraArgs = []) {
  const r = spawnSync('node', [join(__dirname, script), dir, ...extraArgs], { encoding: 'utf8', timeout: 300000 });
  console.log(`--- ${label} (exit ${r.status}) ---`);
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  return r.status;
}
for (const [dir, label] of [[build1Dir, 'build-1'], [build2Dir, 'build-2']]) {
  run('../../scripts/qa-site.mjs', dir, `${label} rendered QA`, ['--closed-day', 'minggu']);
  run('roda-pagi-checks.mjs', dir, `${label} keyboard + fact checks`);
}

function readJson(p) { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } }
function summary(buildDir) {
  const qa = readJson(join(buildDir, 'qa', 'qa.json'));
  const checks = readJson(join(buildDir, 'qa', 'checks.json'));
  if (!qa && !checks) return { note: 'NO QA OUTPUT — both scripts failed; see console above.' };
  return {
    qaVerdict: qa?.summary?.verdict ?? null,
    critical: qa?.summary?.critical ?? null, major: qa?.summary?.major ?? null, minor: qa?.summary?.minor ?? null,
    overflowWidths: qa?.summary?.overflowWidths ?? null,
    contrastFails: qa?.contrast?.fails ?? null, contrastPairs: qa?.contrast?.pairs?.length ?? null,
    axeViolations: qa?.summary?.axeViolations ?? null,
    formSteps: (qa?.form?.steps || []).map((s) => `${s.step}: ${s.result} — ${(s.output || s.detail || '').slice(0, 120)}`),
    findings: (qa?.findings || []).map((f) => `[${f.severity}] ${f.area}: ${f.message}`),
    keyboardFocusable: checks?.keyboard?.focusableCount ?? null,
    skipLink: checks?.keyboard?.skipLink ?? null,
    factsMissing: checks ? Object.entries(checks.facts).filter(([, v]) => !v.found).map(([k]) => k) : null,
    servicePricesWrong: checks ? checks.servicePrices.filter((r) => r.ok === false).map((r) => r.option) : null,
    forbiddenFlags: checks ? checks.forbidden : null,
    externalRefs: checks?.externalReferences ?? null,
  };
}
const s1 = summary(build1Dir);
const s2 = summary(build2Dir);

const sheet = `# Roda Pagi — blind score sheet (run ${stamp})

Scored blind: build-1 / build-2. The key is sealed in \`.sealed/key.json\` — **do not open it until the rubric below is filled for both builds**. Fill scores from the evidence in each build's \`qa/\` folder (qa.json, checks.json, screenshots) plus looking at the renders at 390 and 1440. Then unblind and apply the win rules.

## Measured evidence (do not edit — generated by blind-score.mjs)

### build-1
\`\`\`json
${JSON.stringify(s1, null, 2)}
\`\`\`

### build-2
\`\`\`json
${JSON.stringify(s2, null, 2)}
\`\`\`

## Checks that need a human eye (not automated)

- **Same-day-before-10.00 rule:** does each build's booking logic agree with the brief (same-day if booked before 10.00, otherwise next working day)? Check the code/render by eye — the QA scripts do not fake the clock.
- **Hero vs form agreement on Sunday:** does the hero say closed Sunday AND the form reject Sunday (already in the form steps above — confirm by looking at the 390 screenshot)?
- **Invented facts:** read the forbidden flags above, then look at the render — anything the brief did not give (testimonials, ratings, WhatsApp, extra services, wrong prices)?
- **Shuffled-render test (visual quality):** show each render to a fresh eye — what business is it, and what does it feel like? A 10 answers both.

## Rubric — fill BLIND (weights from docs/what-ten-looks-like.md)

| Dimension (weight) | build-1 /10 | build-2 /10 | Evidence (one line each) |
|---|---|---|---|
| Visual quality (25%) |  |  |  |
| Creative intelligence / differentiation (15%) |  |  |  |
| Direction-to-implementation fidelity (12%) |  |  |  |
| Business understanding / commercial usefulness (10%) |  |  |  |
| Responsive art direction (10%) |  |  |  |
| Functional / interaction quality (8%) |  |  |  |
| Architecture / maintainability (7%) |  |  |  |
| Accessibility, performance, security (6%) |  |  |  |
| Workflow efficiency / complexity (5%) |  |  |  |
| Research / reference intelligence (2%) |  |  |  |
| **Weighted total** |  |  |  |

Also record per arm (from Aman's run notes, NOT from the files): messages used, contract approved as-is / revised / rejected (arm B only), anything GPT said it could not do.

## Win rules (from gpt/AB-TEST-GPT.md — apply AFTER unblinding)

- **B wins** if its weighted score is higher **and** Aman prefers it, or it has clearly fewer first-render defects (benchmark baseline: 9 contrast failures + 1 unreadable caption + 1 focus defect on the first Rumah Ranu R4 render).
- **A wins** if its score is higher, or Aman prefers it, or the scores are within noise (±0.3) and B took more of Aman's time. Then the pack is overhead, not an upgrade — say so.
- **Neither wins** if both are below the level Aman would show a client. Then the lesson is about the model, not the pack.
- **Aman's verdict is binding** and outweighs the scores. A system that wins on points and loses on his eye has not won.

## Run artefacts

- build-1: \`build-1/qa/qa.json\`, \`build-1/qa/checks.json\`, screenshots in \`build-1/qa/\`
- build-2: \`build-2/qa/qa.json\`, \`build-2/qa/checks.json\`, screenshots in \`build-2/qa/\`
- Sealed key: \`.sealed/key.json\` (open only after the rubric above is filled)
`;
writeFileSync(join(runDir, 'SCORE-SHEET.md'), sheet);
console.log(`\nBlind run ready: ${runDir}`);
console.log('  build-1 and build-2 scored with the Sunday-patched QA + keyboard/fact checks.');
console.log('  SCORE-SHEET.md is written with the measured evidence and a blank rubric.');
console.log('  The A/B key is sealed in .sealed/key.json — it was NOT printed and must stay closed until scoring is done.');
console.log('  Next: fill the rubric blind in SCORE-SHEET.md, then unblind, then apply the win rules.');
