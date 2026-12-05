import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const coreRoot = resolve(process.cwd(), "../..");
const read = (path) => readFileSync(resolve(coreRoot, path), "utf8");

const guide = read("ADES_GUIDE.md");
const app = read("implementation-kits/react-vite/src/App.tsx");
const shellCss = read("implementation-kits/react-vite/src/styles.css");
const kitReadme = read("implementation-kits/react-vite/README.md");
const packageJson = JSON.parse(read("implementation-kits/react-vite/package.json"));
const kitPlaywright = read("implementation-kits/react-vite/playwright.config.js");
const starterPlaywright = read("implementation-kits/react-vite/playwright.starter.config.js");
const qaWorkflow = read("../.github/workflows/ades-quality.yml");
const brief = read("ADES_PROJECT_BRIEF.md");
const operatorReadme = read("../README.md");

test("north-star covers whole-site structure and high-resolution responsive detail", () => {
  assert.match(guide, /North-star Visual Pack/);
  assert.match(guide, /whole-site overview frame/);\n  assert.match(guide, /whole-site overview\/contact sheet/);\n  assert.match(guide, /tablet adaptation frames/);\n  assert.match(guide, /high-resolution and legible/);
  assert.match(guide, /three to five separate desktop story\/detail frames/);
  assert.match(guide, /mobile art-direction frames/);
});

test("every material generated asset requires exact operator-approved prompt revision", () => {
  assert.match(guide, /Operator approval before generation is mandatory/);
  assert.match(guide, /exact generation brief\/prompt/);
  assert.match(guide, /best alternative/);
  assert.match(guide, /explicit approve\/reject decision for that exact prompt version/);
});

test("asset retries are evidence-led and creative critiques disclose independence", () => {
  assert.match(guide, /blindly repeat the same prompt after a known failure/);
  assert.match(guide, /Evidence-led creative challenge before operator review/);
  assert.match(guide, /SELF-REVIEW \/ NOT INDEPENDENT/);
});

test("the canonical Project Brief stores mode-aware visual direction and north-star evidence", () => {
  assert.match(brief, /Approved one-page Visual Contract/);
  assert.match(brief, /creative thesis and visitor feeling/);
  assert.match(brief, /every text foreground-background contrast ratio/);
  assert.match(brief, /independent mobile composition\/crop/);
  assert.match(brief, /North-star Visual Packs/);
  assert.match(brief, /exact approved prompt revisions and operator decisions/);
  assert.match(brief, /frame \+ prompt-approval evidence/);
  assert.match(brief, /single_agent_end_to_end.*NOT_APPLICABLE/);
  assert.match(guide, /Lean single-agent creative path — authoritative mode-specific rule/);
  assert.match(guide, /Do not run the mandatory three-concept R1, North-star Visual Pack or R2 synthesis cycle in this mode/);
  assert.doesNotMatch(guide, /In \`single_agent_end_to_end\`, that one identity is both Lead and Execution Agent and completes R1→self-created North-star Visual Pack→R2/);
});

test("delegation, operator decision packets and shift-left QA remain in the operating contract", () => {
  assert.match(guide, /Delegation and resource orchestration/);
  assert.match(guide, /decision packet/);
  assert.match(guide, /Quality gates shift left — test while building, not after/);
  assert.match(guide, /Build in coherent slices/);
  assert.match(guide, /acceptance matrix/);
});

test("hero and colour exploration are not constrained to a default house style", () => {
  assert.match(guide, /Colour exploration/);
  assert.match(guide, /full-width or full-section image/);
  assert.match(guide, /materially different palette families/);
  assert.match(guide, /half-width hero is valid only/);
  assert.match(guide, /not the default starting point/);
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
  assert.doesNotMatch(qaWorkflow, /if:\\s*github\\.event_name\\s*==\\s*'workflow_dispatch'/);
  assert.match(qaWorkflow, /if: always\\(\\)/);
  assert.match(qaWorkflow, /Audit the kit, Starter, and Business examples/);
});

test("React/Vite default route stays neutral while the former showcase is opt-in", () => {
  assert.match(app, /data-ades-neutral-shell/);
  assert.match(app, /__kit-playground/);
  assert.doesNotMatch(app, /SiteHeader|hero-art|composition-grid|--accent/);
  assert.doesNotMatch(shellCss, /--accent|--paper|--serif|hero-art|composition-grid/);
  assert.match(kitReadme, /opt-in component playground at .*__kit-playground/);
  assert.match(kitReadme, /no preselected brand, palette, hero/);
});

test("semantic typography and six non-compensatory hard gates are Core quality controls", () => {
  const typography = read("implementation-kits/react-vite/scripts/typography-audit.mjs");
  const hardGates = read("implementation-kits/react-vite/scripts/quality-gates.mjs");
  assert.match(guide, /Semantic typography evidence/);
  assert.match(guide, /Six non-compensatory critical hard gates/);
  assert.match(guide, /not a weighted score/);
  assert.match(guide, /at 10px or below also requires a documented project-specific reason/);
  assert.match(typography, /bodyCopyMinimum: 14/);
  assert.match(typography, /bodyCopyTarget: 16/);
  assert.match(typography, /controls: 13/);
  assert.match(typography, /secondaryLabels: 11/);
  assert.match(typography, /decorativeAtOrBelowMinimum/);
  assert.match(typography, /data-ades-text-role/);
  assert.match(hardGates, /REQUIRED_CRITICAL_GATES/);
  assert.match(hardGates, /NOT_VERIFIED/);
  assert.match(hardGates, /WAIVED/);
  assert.match(brief, /Six non-compensatory critical gates/);
  assert.ok(packageJson.scripts["test:unit"].includes("typography-audit.test.mjs"));
  assert.ok(packageJson.scripts["test:unit"].includes("quality-gates.test.mjs"));
});

test("G3/G4 operator handover includes a repository-specific local preview runbook", () => {
  assert.match(operatorReadme, /runbook local preview yang siap pakai dan spesifik terhadap repository\/commit/);
  assert.match(operatorReadme, /perintah install bila perlu/);
  assert.match(operatorReadme, /perintah start/);
  assert.match(operatorReadme, /cara menghentikan server/);
  assert.match(operatorReadme, /jangan memberi instruksi generik atau meminta operator menebak/);
});

test("the Guide owns the consolidated production experience and QA contract", () => {
  assert.match(guide, /single authoritative ADES website-experience, production-quality and G3\/G4 QA contract/);
  assert.match(guide, /creative-contract\.json/);
  assert.match(guide, /intrinsic-pixel-to-rendered-size ratio/);
  assert.match(guide, /Tab and Shift\+Tab within the dialog/);
  assert.match(guide, /CRITICAL and MAJOR findings/);
  assert.doesNotMatch(guide, /UWES|ADES_UNIVERSAL_WEBSITE_EXPERIENCE_STANDARD/);
  assert.match(brief, /Project-native executable creative contract/);
});
