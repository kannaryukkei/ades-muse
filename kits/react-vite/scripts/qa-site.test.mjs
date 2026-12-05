import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeRoute, parseArgs, slugify, summarizePerformanceSnapshot, summarizeTypographySnapshot, evaluatePerformanceBudgets } from "./qa-site.mjs";

test("requires a site URL and documents supported options", () => {
  assert.throws(() => parseArgs([]), /Usage:/);
  const options = parseArgs(["--url", "http://localhost:4173", "--routes", "/,/about/", "--viewports", "1440x900,390x844"]);
  assert.deepEqual(options.routes, ["/", "/about/"]);
  assert.deepEqual(options.viewports, [{ width: 1440, height: 900 }, { width: 390, height: 844 }]);
});

test("rejects malformed viewport values and missing option values", () => {
  assert.throws(() => parseArgs(["--url", "http://localhost", "--viewports", "mobile"]), /Invalid viewport/);
  assert.throws(() => parseArgs(["--url", "http://localhost", "--viewports", "0x900"]), /positive/);
  assert.throws(() => parseArgs(["--url", "http://localhost", "--routes", ","]), /At least one route/);
  assert.throws(() => parseArgs(["--url"]), /Missing value/);
});

test("normalizes route prefixes and creates safe screenshot slugs", () => {
  assert.equal(normalizeRoute("about"), "/about");
  assert.equal(normalizeRoute("/"), "/");
  assert.equal(slugify("/projects/our-work/"), "projects-our-work");
});


test("summarizes observed navigation, paint, layout stability and resource transfer metrics", () => {
  const result = summarizePerformanceSnapshot({
    navigation: {
      domainLookupStart: 0,
      domainLookupEnd: 4,
      connectStart: 4,
      connectEnd: 29,
      responseStart: 50,
      responseEnd: 95,
      domContentLoadedEventEnd: 230,
      loadEventEnd: 340,
    },
    paints: [
      { name: "first-paint", startTime: 20.4 },
      { name: "first-contentful-paint", startTime: 55.6 },
    ],
    observers: { lcp: 900.2, cls: 0.12345, longTaskMs: 11.6 },
    resources: [
      { name: "https://site.test/hero.webp", initiatorType: "img", transferSize: 500 },
      { name: "https://site.test/app.js", initiatorType: "script", transferSize: 0 },
      { name: "https://site.test/texture.webp", initiatorType: "css", transferSize: 200 },
    ],
  });

  assert.deepEqual(result, {
    dnsLookupMs: 4,
    connectionMs: 25,
    responseMs: 45,
    domContentLoadedMs: 230,
    loadEventMs: 340,
    firstPaintMs: 20,
    firstContentfulPaintMs: 56,
    largestContentfulPaintMs: 900,
    cumulativeLayoutShift: 0.1235,
    longTaskMs: 12,
    resourceCount: 3,
    transferredBytes: 700,
    imageResourceCount: 2,
    imageTransferredBytes: 700,
  });
});

test("performance budgets flag slow, unstable or oversized pages without inventing missing metrics", () => {
  const over = evaluatePerformanceBudgets({
    largestContentfulPaintMs: 4800,
    cumulativeLayoutShift: 0.14,
    longTaskMs: 650,
    transferredBytes: 3_500_000,
  });
  assert.equal(over.status, "BUDGET_EXCEEDED");
  assert.deepEqual(over.violations.map(item => item.metric), [
    "largestContentfulPaintMs",
    "cumulativeLayoutShift",
    "longTaskMs",
    "transferredBytes",
  ]);

  const unavailable = evaluatePerformanceBudgets({
    largestContentfulPaintMs: null,
    cumulativeLayoutShift: 0.02,
    longTaskMs: 10,
    transferredBytes: null,
  });
  assert.equal(unavailable.status, "NOT_VERIFIED");
  assert.deepEqual(unavailable.unavailable, ["largestContentfulPaintMs", "transferredBytes"]);
  assert.deepEqual(unavailable.violations, []);

  const healthy = evaluatePerformanceBudgets({
    largestContentfulPaintMs: 1800,
    cumulativeLayoutShift: 0.03,
    longTaskMs: 40,
    transferredBytes: 900_000,
  });
  assert.equal(healthy.status, "WITHIN_BUDGET");
});

test("reports unavailable performance entries without inventing zero timings", () => {
  const result = summarizePerformanceSnapshot({
    navigation: null,
    paints: [],
    observers: {},
    resources: [],
  });

  assert.equal(result.domContentLoadedMs, null);
  assert.equal(result.firstContentfulPaintMs, null);
  assert.equal(result.largestContentfulPaintMs, null);
  assert.equal(result.cumulativeLayoutShift, null);
  assert.equal(result.transferredBytes, null);
  assert.equal(result.resourceCount, 0);
});



test("summarizes rendered typography findings by semantic text role without scoring the design", () => {
  const result = summarizeTypographySnapshot([
    { role: "copy", selector: "p.intro", fontSizePx: 12, lineHeightPx: 18, lineHeightRatio: 1.5, fontFamily: "Inter, sans-serif", fontWeight: "400", textLength: 80 },
    { role: "control", selector: "button.submit", fontSizePx: 12, lineHeightPx: 16, fontWeight: "600", textLength: 8 },
    { role: "secondary", selector: "small.caption", fontSizePx: 10, lineHeightPx: 12, fontWeight: "400", textLength: 20 },
    { role: "heading", selector: "h1", fontSizePx: 48, lineHeightPx: 52, fontWeight: "700", textLength: 14 },
  ]);

  assert.equal(result.inspectedTextRuns, 4);
  assert.equal(result.minimumFontSizePx, 10);
  assert.deepEqual(result.reviewBaselinesPx, {
    bodyCopy: 14,
    bodyCopyTarget: 16,
    supporting: 14,
    controls: 13,
    secondaryLabels: 11,
    decorativeMinimum: 10,
  });
  assert.equal(result.belowBodyCopyTarget.count, 1);
  assert.match(result.belowBodyCopyTarget.note, /not automatically a failure/);
  assert.equal(result.belowBodyCopyGuideline.count, 1);
  assert.equal(result.belowBodyCopyGuideline.samples[0].selector, "p.intro");
  assert.equal(result.belowBodyCopyGuideline.samples[0].fontFamily, "Inter, sans-serif");
  assert.equal(result.belowBodyCopyGuideline.samples[0].lineHeightRatio, 1.5);
  assert.equal(result.belowControlGuideline.count, 1);
  assert.equal(result.belowControlGuideline.samples[0].selector, "button.submit");
  assert.equal(result.belowSecondaryLabelGuideline.count, 1);
  assert.equal(result.belowSecondaryLabelGuideline.samples[0].selector, "small.caption");
  assert.match(result.note, /Review findings only/);
});

test("keeps typography metrics unavailable rather than inventing a minimum", () => {
  const result = summarizeTypographySnapshot([]);
  assert.equal(result.inspectedTextRuns, 0);
  assert.equal(result.minimumFontSizePx, null);
  assert.equal(result.belowBodyCopyGuideline.count, 0);
  assert.equal(result.belowControlGuideline.count, 0);
  assert.equal(result.belowSecondaryLabelGuideline.count, 0);
});


test("browser typography audit uses the shared semantic collector and does not retain page copy", async () => {
  const source = await readFile(new URL("./qa-site.mjs", import.meta.url), "utf8");
  const collector = await readFile(new URL("./typography-audit.mjs", import.meta.url), "utf8");
  assert.match(source, /collectTypographySnapshot\(page\)/);
  assert.match(collector, /fontLoading:/);
  assert.match(collector, /failedFaces:/);
  assert.match(collector, /fontFamily: style\.fontFamily/);
  assert.match(collector, /textLength/);
  assert.doesNotMatch(collector, /text: directText/);
  assert.doesNotMatch(collector, /T1|NARA|Nusa Forma|intro-note|bag-count/);
});

test("canonical ADES Quality workflow always runs browser QA", async () => {
  const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
  const workflow = await readFile(path.join(repositoryRoot, ".github/workflows/ades-quality.yml"), "utf8");
  assert.match(workflow, /^on:\s*\n\s+push:/m);
  assert.match(workflow, /^on:[\s\S]*?pull_request:/m);
  assert.match(workflow, /npm ci/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /npm run test:e2e && npm run test:starter/);\n  assert.doesNotMatch(workflow, /if:\\s*github\\.event_name\\s*==\\s*workflow_dispatch/);\n  assert.match(workflow, /if: always\\(\\)/);
});

test("full-page site audit emulates reduced motion so scroll-reveal content is captured", async () => {
  const source = await readFile(new URL("./qa-site.mjs", import.meta.url), "utf8");
  assert.match(source, /reducedMotion:\s*"reduce"/);
  assert.match(source, /fullPage screenshot alone does not trigger those intersections/);
});
