import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
  classifyTypographyRole,
  collectTypographySnapshot,
  summarizeTypographySnapshot,
  TYPOGRAPHY_REVIEW_BASELINES_PX,
} from "./typography-audit.mjs";

test("generic text defaults to essential body copy and semantic small text is secondary", () => {
  assert.equal(classifyTypographyRole({ tagName: "span" }), "copy");
  assert.equal(classifyTypographyRole({ tagName: "p" }), "copy");
  assert.equal(classifyTypographyRole({ tagName: "small" }), "secondary");
  assert.equal(classifyTypographyRole({ tagName: "time" }), "secondary");
});

test("interactive text takes precedence over explicit visual roles", () => {
  assert.equal(classifyTypographyRole({ tagName: "button" }), "control");
  assert.equal(classifyTypographyRole({ tagName: "label" }), "control");
  assert.equal(
    classifyTypographyRole({ tagName: "span", interactive: true, explicitRole: "decorative" }),
    "control"
  );
});

test("valid explicit roles override heading and metadata defaults", () => {
  assert.equal(classifyTypographyRole({ tagName: "h2", explicitRole: "supporting" }), "supporting");
  assert.equal(classifyTypographyRole({ tagName: "span", explicitRole: "decorative" }), "decorative");
  assert.equal(classifyTypographyRole({ tagName: "span", explicitRole: "secondary" }), "secondary");
  assert.equal(classifyTypographyRole({ tagName: "span", explicitRole: "unknown" }), "copy");
});

test("aria-hidden does not make visible text decorative", () => {
  assert.equal(classifyTypographyRole({ tagName: "span", ariaHidden: true }), "copy");
});

test("semantic headings remain separately classified", () => {
  for (const tagName of ["h1", "h2", "h3", "h4", "h5", "h6"]) {
    assert.equal(classifyTypographyRole({ tagName }), "heading");
  }
});

test("Core typography review floors and default body-copy target remain distinct", () => {
  assert.deepEqual(TYPOGRAPHY_REVIEW_BASELINES_PX, {
    bodyCopyMinimum: 14,
    bodyCopyTarget: 16,
    supporting: 14,
    controls: 13,
    secondaryLabels: 11,
    decorativeMinimum: 10,
  });

  const result = summarizeTypographySnapshot([
    { role: "copy", selector: "p.body", fontSizePx: 15 },
    { role: "copy", selector: "p.micro", fontSizePx: 12 },
    { role: "supporting", selector: ".support", fontSizePx: 13 },
    { role: "control", selector: "button", fontSizePx: 12 },
    { role: "secondary", selector: "time", fontSizePx: 10 },
    { role: "decorative", selector: "[data-ades-decorative]", fontSizePx: 9 },
    { role: "decorative", selector: "[data-ades-decorative=small]", fontSizePx: 10 },
    { role: "heading", selector: "h1", fontSizePx: 44 },
  ]);

  assert.equal(result.belowBodyCopyGuideline.count, 1);
  assert.equal(result.belowBodyCopyGuideline.samples[0].selector, "p.micro");
  assert.equal(result.belowBodyCopyTarget.count, 2);
  assert.equal(result.belowSupportingGuideline.count, 1);
  assert.equal(result.belowControlGuideline.count, 1);
  assert.equal(result.belowSecondaryLabelGuideline.count, 1);
  assert.equal(result.belowDecorativeMinimum.count, 1);
  assert.equal(result.decorativeAtOrBelowMinimum.count, 2);
  assert.match(result.decorativeAtOrBelowMinimum.note, /documented project-specific reason/);
  assert.equal(result.roleCounts.headings, 1);
  assert.match(result.note, /not a visual-quality score/);
});

test("font loading diagnostics preserve failure state and explain FontFaceSet limits", () => {
  const result = summarizeTypographySnapshot([], {
    supported: true,
    status: "loaded",
    faceCount: 2,
    faces: [
      { family: "Inter", status: "loaded", style: "normal", weight: "400" },
      { family: "Broken Font", status: "error", style: "normal", weight: "400" },
    ],
    failedFaces: [{ family: "Broken Font", style: "normal", weight: "400" }],
  });

  assert.equal(result.fontLoading.registrationStatus, "load-failed");
  assert.equal(result.fontLoading.faceStatusCounts.loaded, 1);
  assert.equal(result.fontLoading.faceStatusCounts.error, 1);
  assert.equal(result.fontLoading.failedFaces[0].family, "Broken Font");
  assert.match(result.fontLoading.note, /do not prove which fallback face rendered/);
});

test("heading diagnostics capture per-level typography and flag skipped levels for review only", () => {
  const result = summarizeTypographySnapshot([], {}, [
    { level: "h1", selector: "h1", fontSizePx: 48, lineHeightPx: 52, letterSpacing: "-1px" },
    { level: "h3", selector: "h3", fontSizePx: 24, lineHeightPx: 30, letterSpacing: "-0.2px" },
  ]);

  assert.deepEqual(result.headingDiagnostics.sequence, ["h1", "h3"]);
  assert.equal(result.headingDiagnostics.byLevel.h1.samples[0].fontSizePx, 48);
  assert.deepEqual(result.headingDiagnostics.potentialSkippedLevelTransitions, [
    { from: "h1", to: "h3", selector: "h3" },
  ]);
  assert.match(result.headingDiagnostics.note, /not an automatic accessibility failure/);
});

test("collector classifies visible DOM runs and returns measurements without page text", async () => {
  const page = {
    evaluate: async () => ({
      textRuns: [
        { descriptor: { tagName: "P" }, selector: "p", fontSizePx: 16, textLength: 28 },
        { descriptor: { tagName: "BUTTON", interactive: true }, selector: "button", fontSizePx: 13, textLength: 6 },
        { descriptor: { tagName: "SMALL" }, selector: "small", fontSizePx: 11, textLength: 9 },
        { descriptor: { tagName: "SPAN", explicitRole: "supporting" }, selector: "span", fontSizePx: 14, textLength: 14 },
      ],
      headingRuns: [{ level: "h1", selector: "h1", fontSizePx: 48, textLength: 12 }],
      fontLoading: { supported: true, status: "loaded", faceCount: 1, faces: [], failedFaces: [] },
    }),
  };

  const result = await collectTypographySnapshot(page);
  assert.deepEqual(result.textRuns.map((item) => item.role), ["copy", "control", "secondary", "supporting"]);
  assert.equal(result.headingRuns[0].level, "h1");
  assert.equal(result.fontLoading.status, "loaded");
  assert.ok(result.textRuns.every((item) => !Object.hasOwn(item, "text")));
});

test("collector requires a Playwright-like page", async () => {
  await assert.rejects(() => collectTypographySnapshot(null), /requires a page/);
});

test("browser collector is stack-agnostic and does not hardcode experimental project classes", async () => {
  const source = await readFile(new URL("./typography-audit.mjs", import.meta.url), "utf8");
  assert.match(source, /data-ades-text-role/);
  assert.match(source, /data-ades-decorative/);
  assert.match(source, /getComputedStyle\(element\)/);
  assert.match(source, /document\.fonts/);
  assert.match(source, /headingRuns/);
  assert.doesNotMatch(source, /NARA|Nusa Forma|bag-count|intro-note|scene-index/);
  assert.doesNotMatch(source, /element\\.value/);
  assert.doesNotMatch(source, /text: directText/);
});
