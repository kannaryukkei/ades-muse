// qa-ades-contract.test.mjs — Muse-native contract tests (Fase 1 rewrite, 11 Dec 2026).
//
// The previous version of this file asserted source-repo guide phrases
// ("North-star Visual Pack", "Colour exploration", "runbook local preview …",
// "Audit the kit, Starter, and Business examples") that do not exist in
// ADES-Muse: ADES.md states "No north-star pack" and the Nusa Forma business
// example was never imported. Those assertions are replaced below with
// assertions against phrases that are actually in ADES.md, PROJECT_BRIEF.md
// and README.md at main 84621e86 (each verified by grep before writing).
// Structure preserved: 12 tests; tests 7 and 9 are unchanged (they passed
// as written in Fase 1). Paths are Muse layout (ADES.md, kits/react-vite/…,
// .github/workflows/ades-quality.yml, PROJECT_BRIEF.md, README.md).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const coreRoot = resolve(process.cwd(), "../..");
const read = (path) => readFileSync(resolve(coreRoot, path), "utf8");

const guide = read("ADES.md");
const app = read("kits/react-vite/src/App.tsx");
const shellCss = read("kits/react-vite/src/styles.css");
const kitReadme = read("kits/react-vite/README.md");
const packageJson = JSON.parse(read("kits/react-vite/package.json"));
const kitPlaywright = read("kits/react-vite/playwright.config.js");
const starterPlaywright = read("kits/react-vite/playwright.starter.config.js");
const qaWorkflow = read(".github/workflows/ades-quality.yml");
const brief = read("PROJECT_BRIEF.md");
const operatorReadme = read("README.md");

test("rendered references replace the north-star pack as whole-site evidence", () => {
  // ADES.md "What this system does not do": "No north-star pack."
  assert.match(guide, /No north-star pack/);
  assert.doesNotMatch(guide, /North-star Visual Pack/);
  assert.match(guide, /at least three live design-reference sites in a real browser, at 1440px and 390px/);
  assert.match(guide, /NOT VERIFIED as visual evidence/);
  assert.match(guide, /A reference you did not render is a reference you did not inspect/);
  assert.match(guide, /No mandatory three concepts/);
});

test("operator approval gates the brief, the contract and the release", () => {
  assert.match(guide, /The operator approves the brief/);
  assert.match(guide, /Nothing is built before this approval/);
  assert.match(guide, /The operator approves the contract/);
  assert.match(guide, /single pre-build gate/);
  assert.match(guide, /The operator approves the release/);
  assert.match(guide, /Release requires 7 or higher/);
  assert.match(guide, /Nothing is invented/);
  assert.match(operatorReadme, /Three approvals are required on every project: brief, contract, release/);
});

test("corrections are evidence-led, capped at two rounds, and critiqued fresh", () => {
  assert.match(guide, /Fix only evidenced defects, from observed evidence/);
  assert.match(guide, /two consecutive clean sweeps/);
  assert.match(guide, /At most two correction rounds/);
  assert.match(guide, /Do not manufacture a change to satisfy a loop/);
  assert.match(guide, /fresh-context critique/);
  assert.match(guide, /one pass from a non-author agent/);
  assert.match(brief, /Fresh-context critique \(lens used, findings, date\)/);
});

test("the canonical Project Brief stores the project state and the v2.7 direction", () => {
  assert.match(brief, /It is the single project-state document/);
  assert.match(brief, /Evidence vocabulary/);
  assert.match(brief, /Five-line summary/);
  assert.match(brief, /Visual Contract \(approved direction\)/);
  assert.match(brief, /Record schemaVersion: 2.7/);
  assert.match(brief, /v2.7 is the canonical version for new projects/);
  assert.match(guide, /The canonical project-state record remains `PROJECT_BRIEF\.md`/);
  assert.match(guide, /no mandatory three-concept R1 \/ R2 synthesis in single-agent mode/);
  assert.doesNotMatch(guide, /In `single_agent_end_to_end`, that one identity is both Lead and Execution Agent/);
});

test("single-agent operation: no roster, no orchestration, decisions in the log", () => {
  assert.match(guide, /No agent roster/);
  assert.match(guide, /No multi-agent orchestration/);
  assert.match(guide, /One agent, one context, one build/);
  assert.match(guide, /The operator reads three artefacts and nothing else/);
  assert.match(guide, /Record who approved it and when, in the decision log/);
  assert.match(brief, /Decision and approval log/);
  assert.match(operatorReadme, /Spending, credentials, deployment, and public release always need explicit authorisation/);
});

test("hero and colour exploration are anti-default, not a house style", () => {
  assert.match(guide, /anti-default review/);
  assert.match(guide, /the familiar cream background, the high-contrast serif headline, the two-column hero, the card grid, the all-caps eyebrow/);
  assert.match(guide, /one justified aesthetic risk/);
  assert.match(guide, /one signature element/);
  assert.match(guide, /full-bleed photo, immersive image, editorial-asymmetric, text-led, or interaction-led/);
  assert.match(guide, /Template-likeness gate/);
  assert.match(guide, /Predictable centered cards/);
  assert.doesNotMatch(guide, /default design-reasoning benchmark/);
});

test("React kit and NARA Playwright suites use separate apps, ports and owned servers", () => {
  assert.ok(kitPlaywright.includes('testMatch: "experience.spec.ts"'));
  assert.ok(starterPlaywright.includes('testMatch: "starter-nara.spec.js"'));
  assert.ok(kitPlaywright.includes("const kitPort = 4178"));
  assert.ok(starterPlaywright.includes("const starterPort = 4179"));
  assert.ok(kitPlaywright.includes("reuseExistingServer: false"));
  assert.ok(starterPlaywright.includes("reuseExistingServer: false"));
  assert.ok(kitPlaywright.includes("npm run preview"));
  assert.ok(starterPlaywright.includes("nara-objects/website"));
  assert.ok(packageJson.scripts["test:e2e"].includes("playwright.config.js"));
  assert.ok(packageJson.scripts["test:starter"].includes("playwright.starter.config.js"));
  assert.ok(/test:e2e.*test:starter/.test(packageJson.scripts.qa));
});

test("canonical GitHub Actions workflow runs browser QA on every quality trigger", () => {
  assert.ok(qaWorkflow.includes("push:"));
  assert.ok(qaWorkflow.includes("pull_request:"));
  assert.ok(qaWorkflow.includes("npm ci"));
  assert.ok(qaWorkflow.includes("workflow_dispatch:"));
  assert.ok(qaWorkflow.includes("npm run test:e2e && npm run test:starter"));
  assert.doesNotMatch(qaWorkflow, /if:\s*github\.event_name\s*==\s*'workflow_dispatch'/);
  assert.match(qaWorkflow, /if: always\(\)/);
  // The real Muse step name. There is deliberately no step named
  // "Audit the kit, Starter, and Business examples": the Nusa Forma
  // business example was never imported into ADES-Muse.
  assert.match(qaWorkflow, /Run kit browser QA \(e2e \+ starter\)/);
  assert.doesNotMatch(qaWorkflow, /Audit the kit, Starter, and Business examples/);
  assert.ok(qaWorkflow.includes("kit-quality:"));
  assert.ok(qaWorkflow.includes("kits/**"));
});

test("React/Vite default route stays neutral while the former showcase is opt-in", () => {
  assert.match(app, /data-ades-neutral-shell/);
  assert.match(app, /__kit-playground/);
  assert.doesNotMatch(app, /SiteHeader|hero-art|composition-grid|--accent/);
  assert.doesNotMatch(shellCss, /--accent|--paper|--serif|hero-art|composition-grid/);
  assert.match(kitReadme, /opt-in component playground at .*__kit-playground/);
  assert.match(kitReadme, /no preselected brand, palette, hero/);
});

test("semantic typography and the six hard gates are Core quality controls", () => {
  const typography = read("kits/react-vite/scripts/typography-audit.mjs");
  const hardGates = read("kits/react-vite/scripts/quality-gates.mjs");
  assert.match(guide, /Body text at least 15px; informative labels at least 11px/);
  assert.match(guide, /At most two type families/);
  assert.match(guide, /type floors by role/);
  assert.match(guide, /six hard gates, five-flag release boundary/);
  assert.match(typography, /bodyCopyMinimum: 14/);
  assert.match(typography, /bodyCopyTarget: 16/);
  assert.match(typography, /controls: 13/);
  assert.match(typography, /secondaryLabels: 11/);
  assert.match(typography, /decorativeAtOrBelowMinimum/);
  assert.match(typography, /data-ades-text-role/);
  assert.match(hardGates, /REQUIRED_CRITICAL_GATES/);
  assert.match(hardGates, /NOT_VERIFIED/);
  assert.match(hardGates, /WAIVED/);
  assert.match(brief, /Refusal checks \(logo\/copy swap, transplant, mobile survival, remove-one-unnecessary-element\)/);
  assert.match(brief, /Known limitations and NOT VERIFIED items/);
  assert.ok(packageJson.scripts["test:unit"].includes("typography-audit.test.mjs"));
  assert.ok(packageJson.scripts["test:unit"].includes("quality-gates.test.mjs"));
});

test("operator handover includes repository-specific local run instructions", () => {
  assert.match(guide, /The handover packet is/);
  assert.match(guide, /run and build instructions/);
  assert.match(guide, /environment variable names only \(never values\)/);
  assert.match(guide, /every NOT VERIFIED item/);
  assert.match(guide, /Live DNS, TLS, and headers are not claimed as verified from a local preview/);
  assert.match(operatorReadme, /Clone and install/);
  assert.match(operatorReadme, /Write the brief: copy `PROJECT_BRIEF\.md`/);
  assert.match(operatorReadme, /Render, verify, verdict: `npm\.cmd run qa:roda-pagi`/);
});

test("the Guide owns the consolidated workflow and QA contract", () => {
  assert.match(guide, /This file remains the canonical workflow and approval authority/);
  assert.match(guide, /The single authoritative operating guide for the consolidated system/);
  assert.match(guide, /No conformance suite/);
  assert.match(guide, /schemas\/visual-contract-v2\.7\.schema\.json/);
  assert.match(guide, /examples\/roda-pagi\/visual-contract\.json/);
  assert.match(brief, /The one-page Visual Contract is recorded here in full/);
  assert.match(operatorReadme, /v2\.7 is canonical for new projects/);
  assert.doesNotMatch(guide, /UWES|ADES_UNIVERSAL_WEBSITE_EXPERIENCE_STANDARD/);
});
