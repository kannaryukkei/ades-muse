import test from "node:test";
import assert from "node:assert/strict";
import { assetSourceMatches, calculateIntrinsicScale, meetsMinimumNaturalDimensions, calculateReadingTime, countWords, evaluateReadingTimeLabel, parseArgs, resolveCreativeDisposition, creativeContractExitCode, inspectCreativeDirectionAtViewport, resolveDirectionSelector, validateCreativeContract } from "./qa-creative-contract.mjs";
import { REQUIRED_CRITICAL_GATES, resolveCriticalGateDisposition, resolveOverallCreativeDisposition } from "./quality-gates.mjs";

const validContract = () => ({
  schemaVersion: 2, projectId: "synthetic-demo", prdVersion: "1.0",
  approvedDirection: "Issue-led illustrated editorial atlas",
  approvalReference: "operator-approval-2026-11-29",
  primaryVisitorTask: "Discover the lead issue and read the featured story.",
  route: "/",
  viewports: [
    { role: "large", width: 1440, height: 900 },
    { role: "medium", width: 768, height: 1024 },
    { role: "small", width: 390, height: 844 },
  ],
  direction: {
    counterfactualVerdict: "DISTINCT",
    visualFingerprint: "Issue-led editorial grammar, illustrated urban scene, typographic reading stage.",
    counterfactualEvidence: "Composition and content are mapped to the approved reading task.",
    r2Decisions: [{ id: "hero-art", visualIntent: "Painterly city illustration", selector: "[data-creative='hero']", r2EvidenceReference: "r2/index.html#hero" }],
    deviations: [],
  },
  content: [{ id: "lead-story", selector: "[data-content='lead']", minimumWords: 900, readingTime: { selector: "[data-reading-time='lead']", wordsPerMinute: 180 } }],
  assets: [{ id: "hero", role: "hero", selector: "[data-asset='hero']", expectedSrc: "/assets/hero.webp", minimumWidthPx: 1200, minimumHeightPx: 600, provenance: { sourceType: "generated", description: "Original synthetic illustration", rightsBasis: "Created for this project" } }],
  primaryCtas: [{ id: "read", selector: "[data-primary-cta='read']", expectedHref: "#story", purpose: "Read the featured story" }],
  criticalGates: REQUIRED_CRITICAL_GATES.map((gate) => ({
    gate, status: "PASS", rationale: "Inspected against the approved project scope and exact candidate.", evidence: ["evidence/hard-gates/" + gate + ".md"],
  })),
  visualReview: {
    status: "COMPLETE", reviewerMode: "lead_self_review", reviewer: "ADES Lead",
    reviewedAt: "2026-11-29T12:00:00Z", counterfactualVerdict: "DISTINCT",
    dimensions: {
      firstImpression: { status: "PASS", evidence: "evidence/desktop.png" },
      artDirectionFidelity: { status: "PASS", evidence: "evidence/desktop.png" },
      hierarchyAndComposition: { status: "PASS", evidence: "evidence/full-page.png" },
      contentCredibility: { status: "PASS", evidence: "evidence/content-review.md" },
      imageryAndMedia: { status: "PASS", evidence: "evidence/desktop.png" },
      sectionRhythm: { status: "PASS", evidence: "evidence/full-page.png" },
      primaryVisitorTask: { status: "PASS", evidence: "evidence/journey.mp4" },
      responsiveArtDirection: { status: "PASS", evidence: "evidence/mobile.png" },
    },
    screenshotEvidence: [
      { role: "large", viewport: "1440x900", path: "evidence/desktop.png" },
      { role: "medium", viewport: "768x1024", path: "evidence/tablet.png" },
      { role: "small", viewport: "390x844", path: "evidence/mobile.png" },
    ],
  },
});

const verifiedGateEvidence = (gates) => ({
  rootAvailable: true,
  checkedCount: gates.reduce((total, gate) => total + gate.evidence.length, 0),
  missing: [],
  outsideRoot: [],
});

test("calculates reading time from observed word count, never from author-entered duration", () => {
  assert.equal(calculateReadingTime(39, 180), 1);
  assert.equal(calculateReadingTime(1440, 180), 8);
  assert.equal(calculateReadingTime(0, 180), 1);
  assert.throws(() => calculateReadingTime(-1, 180), /non-negative/);
  assert.throws(() => calculateReadingTime(50, 0), /greater than zero/);
});

test("counts rendered words and detects a false reading-time claim", () => {
  const shortDraft = "Pagi tidak datang sekaligus. Ia disusun satu kegiatan kecil setelah kegiatan lainnya.";
  const words = countWords(shortDraft);
  assert.equal(words, 12);
  assert.equal(calculateReadingTime(words, 180), 1);
  assert.deepEqual(evaluateReadingTimeLabel(words, "8 menit baca", 180), {
    accurate: false,
    displayedMinutes: 8,
    expectedMinutes: 1,
  });
});

test("separates image load success from minimum intrinsic dimensions", () => {
  assert.equal(meetsMinimumNaturalDimensions(1200, 700, 1200, 700), true);
  assert.equal(meetsMinimumNaturalDimensions(380, 219, 1200, 700), false);
  assert.equal(meetsMinimumNaturalDimensions(1200, 699, 1200, 700), false);
  assert.equal(meetsMinimumNaturalDimensions(0, 700, 1200, 700), false);
});

test("measures raster source pixels against the actual rendered CSS box", () => {
  assert.equal(calculateIntrinsicScale(1200, 700, 600, 350), 2);
  assert.equal(calculateIntrinsicScale(380, 219, 686, 397), Math.min(380 / 686, 219 / 397));
  assert.equal(calculateIntrinsicScale(380, 219, 0, 397), null);
  assert.equal(calculateIntrinsicScale(0, 219, 686, 397), null);
});

test("matches the exact approved asset origin and path, not only a similar filename", () => {
  assert.equal(assetSourceMatches("/assets/hero.webp", "/assets/hero.webp", "https://site.test/"), true);
  assert.equal(assetSourceMatches("https://unapproved.test/assets/hero.webp", "/assets/hero.webp", "https://site.test/"), false);
  assert.equal(assetSourceMatches("/assets/replacement.svg", "/assets/approved.webp", "https://site.test/"), false);
});

test("regression: rejected SELA V0 short excerpt cannot claim an eight-minute read or substitute its R2 hero asset", () => {
  const rejectedExcerpt = "Pagi tidak datang sebagai satu peristiwa. Ia muncul melalui urutan kecil: pintu besi yang dinaikkan, gelas yang disusun, air yang disiramkan ke lantai, dan langkah yang mulai mengisi trotoar. Ketika hari bergerak semakin cepat, semua itu menyatu menjadi latar.";
  const words = countWords(rejectedExcerpt);
  assert.equal(words, 39);
  assert.deepEqual(evaluateReadingTimeLabel(words, "8 menit baca", 180), {
    accurate: false,
    displayedMinutes: 8,
    expectedMinutes: 1,
  });
  assert.equal(assetSourceMatches("/assets/city-illustration.svg", "/assets/painterly-city-hero.webp", "https://sela.test/"), false);
});

test("capture-only writes evidence without claiming readiness when review or gates remain unverified", () => {
  assert.equal(creativeContractExitCode("NOT_VERIFIED", true), 0);
  assert.equal(creativeContractExitCode("CREATIVE_REVIEW_REQUIRED", true), 0);
  assert.equal(creativeContractExitCode("REVIEW_WITH_WAIVERS", true), 0);
  assert.equal(creativeContractExitCode("NOT_VERIFIED", false), 1);
  assert.equal(creativeContractExitCode("REVIEW_WITH_WAIVERS", false), 1);
});

test("capture-only still fails on measurable defects and hard blockers", () => {
  assert.equal(creativeContractExitCode("CORRECTION_REQUIRED", true), 1);
  assert.equal(creativeContractExitCode("BLOCKED", true), 1);
});

test("creative disposition blocks defects and missing rendered review separately", () => {
  assert.equal(resolveCreativeDisposition({ findings: ["short content"] }), "CORRECTION_REQUIRED");
  assert.equal(resolveCreativeDisposition({ reviewFailures: ["first impression failed"] }), "CORRECTION_REQUIRED");
  assert.equal(resolveCreativeDisposition({ reviewBlockers: ["visual review not completed"] }), "CREATIVE_REVIEW_REQUIRED");
  assert.equal(resolveCreativeDisposition({ directionVerdict: "DISTINCT" }), "READY_FOR_OPERATOR_REVIEW");
});

test("accepts an alternate screenshot directory for locked or unavailable evidence paths", () => {
  const parsed = parseArgs([
    "--url", "http://127.0.0.1:4173",
    "--contract", "creative-contract.json",
    "--output", "report.json",
    "--screenshot-dir", "evidence/creative-review-v1.1",
  ]);
  assert.ok(parsed.screenshotDirectory.replaceAll("\\", "/").endsWith("evidence/creative-review-v1.1"));
});

test("requires URL, contract and output", () => {
  assert.throws(() => parseArgs([]), /Usage:/);
  const parsed = parseArgs(["--url", "http://127.0.0.1:4173", "--contract", "creative-contract.json", "--output", "report.json"]);
  assert.equal(parsed.captureOnly, false);
});

test("accepts a complete creative contract structure", () => {
  assert.deepEqual(validateCreativeContract(validContract()), []);
});

test("allows NOT_VERIFIED fingerprint during capture-only review, but keeps readiness blocked", () => {
  const contract = validContract();
  contract.direction.counterfactualVerdict = "NOT_VERIFIED";
  contract.visualReview.status = "NOT_REVIEWED";
  assert.deepEqual(validateCreativeContract(contract), []);
  assert.equal(resolveCreativeDisposition({ reviewBlockers: ["visual review pending"], directionVerdict: "NOT_VERIFIED" }), "CREATIVE_REVIEW_REQUIRED");
});

test("a TOO_INTERCHANGEABLE fingerprint blocks production review for substantive revision", () => {
  const contract = validContract();
  contract.direction.counterfactualVerdict = "TOO_INTERCHANGEABLE";
  assert.deepEqual(validateCreativeContract(contract), []);
  assert.equal(resolveCreativeDisposition({ directionVerdict: "TOO_INTERCHANGEABLE" }), "CORRECTION_REQUIRED");
});

test("requires R2 decision mappings and exact approval for material deviations", () => {
  const contract = validContract();
  contract.direction.r2Decisions[0].selector = "";
  contract.direction.deviations.push({ change: "Replace approved hero art", reason: "easier" });
  const errors = validateCreativeContract(contract);
  assert.ok(errors.some((item) => item.includes("R2 decision hero-art")));
  assert.ok(errors.some((item) => item.includes("R2 deviation")));
});

test("requires PRD-derived word minimums and an explicit reading-time rule", () => {
  const contract = validContract();
  contract.content[0].minimumWords = 0;
  contract.content[0].readingTime.wordsPerMinute = 0;
  const errors = validateCreativeContract(contract);
  assert.ok(errors.some((item) => item.includes("minimumWords")));
  assert.ok(errors.some((item) => item.includes("wordsPerMinute")));
});

test("validates optional raster intrinsic-scale thresholds while allowing scalable vector assets to omit them", () => {
  const contract = validContract();
  assert.deepEqual(validateCreativeContract(contract), []);
  contract.assets[0].minimumIntrinsicScale = 1.5;
  assert.deepEqual(validateCreativeContract(contract), []);
  contract.assets[0].minimumIntrinsicScale = 0.75;
  assert.ok(validateCreativeContract(contract).some((item) => item.includes("minimumIntrinsicScale")));
});

test("requires media provenance, rights basis and delivered dimensions", () => {
  const contract = validContract();
  delete contract.assets[0].provenance.rightsBasis;
  contract.assets[0].minimumWidthPx = 0;
  const errors = validateCreativeContract(contract);
  assert.ok(errors.some((item) => item.includes("rightsBasis")));
  assert.ok(errors.some((item) => item.includes("minimumWidthPx")));
});

test("blocks fake primary CTA destinations", () => {
  const contract = validContract();
  contract.primaryCtas[0].expectedHref = "#";
  assert.ok(validateCreativeContract(contract).some((item) => item.includes("placeholder")));
});

test("does not treat missing visual review as an automatic pass", () => {
  const contract = validContract();
  contract.visualReview.status = "NOT_REVIEWED";
  assert.deepEqual(validateCreativeContract(contract), []);
  assert.equal(contract.visualReview.status, "NOT_REVIEWED");
});

test("requires evidence for PASS visual-review dimensions", () => {
  const contract = validContract();
  contract.visualReview.dimensions.firstImpression = { status: "PASS", evidence: "" };
  contract.visualReview.dimensions.imageryAndMedia = { status: "NOT_VERIFIED" };
  const errors = validateCreativeContract(contract);
  assert.ok(errors.some((item) => item.includes("needs evidence")));
});

test("completed visual review requires large, medium and small screenshot references", () => {
  const contract = validContract();
  contract.visualReview.screenshotEvidence = [{ role: "large", viewport: "1440x900", path: "evidence/desktop.png" }];
  const errors = validateCreativeContract(contract);
  assert.ok(errors.some((item) => item.includes("medium viewport")));
  assert.ok(errors.some((item) => item.includes("small viewport")));
});

test("requires large, medium and small viewport evidence states", () => {
  const contract = validContract();
  contract.viewports = [{ role: "large", width: 1440, height: 900 }];
  const errors = validateCreativeContract(contract);
  assert.ok(errors.some((item) => item.includes("medium viewport")));
  assert.ok(errors.some((item) => item.includes("small viewport")));
});


test("creative contract requires all six non-compensatory hard gates", () => {
  const contract = validContract();
  assert.deepEqual(validateCreativeContract(contract), []);
  contract.criticalGates.pop();
  assert.ok(validateCreativeContract(contract).some((item) => item.includes("must appear exactly once")));
});

test("critical gate failure overrides creative readiness in the production report", () => {
  const contract = validContract();
  contract.criticalGates.find((gate) => gate.gate === "primary_task").status = "BLOCKED";
  const hardGates = resolveCriticalGateDisposition(contract.criticalGates);
  assert.equal(hardGates.status, "BLOCKED");
  assert.equal(resolveOverallCreativeDisposition("READY_FOR_OPERATOR_REVIEW", hardGates.status), "BLOCKED");
});

test("unverified hard gates cannot be converted into readiness by a completed visual review", () => {
  const contract = validContract();
  const rights = contract.criticalGates.find((gate) => gate.gate === "rights");
  rights.status = "NOT_VERIFIED";
  rights.evidence = [];
  const hardGates = resolveCriticalGateDisposition(contract.criticalGates);
  assert.equal(hardGates.status, "NOT_VERIFIED");
  assert.equal(resolveOverallCreativeDisposition("READY_FOR_OPERATOR_REVIEW", hardGates.status), "NOT_VERIFIED");
});

test("explicit gate waiver remains a non-pass review disposition", () => {
  const contract = validContract();
  const gate = contract.criticalGates.find((item) => item.gate === "responsive");
  gate.status = "WAIVED";
  gate.operatorApprovalReference = "brief-approval-2026-11-30";
  gate.residualRisk = "One documented low-frequency tablet transition remains.";
  const hardGates = resolveCriticalGateDisposition(contract.criticalGates, verifiedGateEvidence(contract.criticalGates));
  assert.equal(hardGates.status, "WAIVED");
  assert.equal(resolveOverallCreativeDisposition("READY_FOR_OPERATOR_REVIEW", hardGates.status), "REVIEW_WITH_WAIVERS");
});

test("resolves viewport-specific R2 selectors and falls back to the shared selector", () => {
  const decision = { selector: ".hero", selectorByViewport: { large: ".hero-desktop", medium: ".hero-tablet", small: ".hero-mobile" } };
  assert.equal(resolveDirectionSelector(decision, "large"), ".hero-desktop");
  assert.equal(resolveDirectionSelector(decision, "medium"), ".hero-tablet");
  assert.equal(resolveDirectionSelector(decision, "small"), ".hero-mobile");
  assert.equal(resolveDirectionSelector({ selector: ".shared-hero" }, "small"), ".shared-hero");
});

test("rejects invalid viewport-specific R2 selector mappings", () => {
  const contract = validContract();
  contract.direction.r2Decisions[0].selectorByViewport = { mobile: ".hero-mobile", small: "" };
  const errors = validateCreativeContract(contract);
  assert.ok(errors.some((item) => item.includes("invalid selectorByViewport entry")));
});

test("checks the selected R2 visual treatment at each responsive viewport", async () => {
  const observed = [];
  const page = { locator(selector) { observed.push(selector); return { async count() { return 1; }, first() { return { async isVisible() { return selector !== ".missing-mobile"; } }; } }; } };
  const contract = { direction: { r2Decisions: [{ id: "hero", visualIntent: "Independent mobile crop", selector: ".hero", selectorByViewport: { large: ".hero-desktop", medium: ".hero-tablet", small: ".missing-mobile" } }] } };
  const large = await inspectCreativeDirectionAtViewport(page, contract, "large");
  const medium = await inspectCreativeDirectionAtViewport(page, contract, "medium");
  const small = await inspectCreativeDirectionAtViewport(page, contract, "small");
  assert.deepEqual(observed, [".hero-desktop", ".hero-tablet", ".missing-mobile"]);
  assert.equal(large.findings.length, 0);
  assert.equal(medium.findings.length, 0);
  assert.equal(small.findings.length, 1);
  assert.match(small.findings[0], /small viewport/);
});
