import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { validateCriticalGates, inspectCriticalGateEvidence, resolveCriticalGateDisposition, resolveOverallCreativeDisposition } from "./quality-gates.mjs";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const REVIEW_DIMENSIONS = [
  "firstImpression", "artDirectionFidelity", "hierarchyAndComposition",
  "contentCredibility", "imageryAndMedia", "sectionRhythm",
  "primaryVisitorTask", "responsiveArtDirection",
];

export function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) throw new Error("Unexpected argument: " + token);
    const key = token.slice(2);
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error("Missing value for --" + key);
    values[key] = value;
    index += 1;
  }
  if (!values.url || !values.contract || !values.output) {
    throw new Error("Usage: node scripts/qa-creative-contract.mjs --url <site-url> --contract <creative-contract.json> --output <report.json> [--capture-only true] [--screenshot-dir <directory>]");
  }
  return {
    url: values.url,
    contract: resolve(values.contract),
    output: resolve(values.output),
    screenshotDirectory: values["screenshot-dir"] ? resolve(values["screenshot-dir"]) : null,
    captureOnly: values["capture-only"] === "true",
  };
}

export function calculateReadingTime(wordCount, wordsPerMinute) {
  if (!Number.isInteger(wordCount) || wordCount < 0) throw new Error("wordCount must be a non-negative integer.");
  if (!Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) throw new Error("wordsPerMinute must be greater than zero.");
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
}

export function countWords(value) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text ? text.split(" ").filter(Boolean).length : 0;
}

export function evaluateReadingTimeLabel(wordCount, label, wordsPerMinute) {
  const expectedMinutes = calculateReadingTime(wordCount, wordsPerMinute);
  const match = /(\d+)/.exec(String(label ?? ""));
  const displayedMinutes = match ? Number(match[1]) : null;
  return {
    accurate: displayedMinutes === expectedMinutes,
    displayedMinutes,
    expectedMinutes,
  };
}

export function assetSourceMatches(actualSrc, expectedSrc, baseUrl) {
  if (!actualSrc || !expectedSrc) return false;
  const actual = new URL(actualSrc, baseUrl);
  const expected = new URL(expectedSrc, baseUrl);
  return actual.origin === expected.origin && actual.pathname === expected.pathname;
}

/**
 * Returns the smaller intrinsic-pixel-to-rendered-CSS-pixel ratio for an image.
 * Raster contracts can require a minimum ratio; scalable vector assets should omit it.
 */
export function calculateIntrinsicScale(naturalWidth, naturalHeight, renderedWidth, renderedHeight) {
  const dimensions = [naturalWidth, naturalHeight, renderedWidth, renderedHeight];
  if (dimensions.some((value) => !Number.isFinite(value) || value <= 0)) return null;
  return Math.min(naturalWidth / renderedWidth, naturalHeight / renderedHeight);
}

export function meetsMinimumNaturalDimensions(naturalWidth, naturalHeight, minimumWidth, minimumHeight) {
  return [naturalWidth, naturalHeight, minimumWidth, minimumHeight].every(
    (value) => Number.isFinite(value) && value > 0,
  ) && naturalWidth >= minimumWidth && naturalHeight >= minimumHeight;
}

export function resolveCreativeDisposition({ findings = [], reviewFailures = [], reviewBlockers = [], directionVerdict = "NOT_VERIFIED" } = {}) {
  if (findings.length || reviewFailures.length || directionVerdict === "TOO_INTERCHANGEABLE") return "CORRECTION_REQUIRED";
  if (reviewBlockers.length || directionVerdict !== "DISTINCT") return "CREATIVE_REVIEW_REQUIRED";
  return "READY_FOR_OPERATOR_REVIEW";
}

/**
 * Capture-only is intentionally incomplete: preserve NOT_VERIFIED in the
 * report, but allow screenshot/evidence capture to finish. Measurable defects
 * and hard blockers still fail the command.
 */
export function creativeContractExitCode(disposition, captureOnly = false) {
  if (["CORRECTION_REQUIRED", "BLOCKED"].includes(disposition)) return 1;
  if (!captureOnly && ["NOT_VERIFIED", "REVIEW_WITH_WAIVERS", "CREATIVE_REVIEW_REQUIRED"].includes(disposition)) return 1;
  return 0;
}

function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function resolveDirectionSelector(decision, viewportRole) {
  return decision?.selectorByViewport?.[viewportRole] ?? decision?.selector ?? null;
}

export function validateCreativeContract(contract) {
  const errors = [];
  if (!contract || typeof contract !== "object" || Array.isArray(contract)) return ["Contract must be a JSON object."];
  if (contract.schemaVersion !== 2) errors.push("schemaVersion must be 2; schemaVersion 2 requires non-compensatory criticalGates.");
  errors.push(...validateCriticalGates(contract.criticalGates));
  for (const key of ["projectId", "prdVersion", "approvedDirection", "approvalReference", "primaryVisitorTask", "route"]) {
    if (!nonEmpty(contract[key])) errors.push(key + " is required.");
  }
  if (nonEmpty(contract.route) && !contract.route.startsWith("/")) errors.push("route must begin with /.");

  const viewports = Array.isArray(contract.viewports) ? contract.viewports : [];
  for (const role of ["large", "medium", "small"]) {
    if (!viewports.some((item) => item?.role === role && Number.isInteger(item.width) && item.width > 0 && Number.isInteger(item.height) && item.height > 0)) {
      errors.push("A positive " + role + " viewport is required.");
    }
  }

  const direction = contract.direction ?? {};
  if (!["DISTINCT", "TOO_INTERCHANGEABLE", "NOT_VERIFIED"].includes(direction.counterfactualVerdict)) {
    errors.push("direction.counterfactualVerdict must be DISTINCT, TOO_INTERCHANGEABLE or NOT_VERIFIED.");
  }
  if (!nonEmpty(direction.visualFingerprint)) errors.push("direction.visualFingerprint is required.");
  if (!nonEmpty(direction.counterfactualEvidence)) errors.push("direction.counterfactualEvidence is required.");
  const decisions = Array.isArray(direction.r2Decisions) ? direction.r2Decisions : [];
  if (!decisions.length) errors.push("At least one material R2 decision mapping is required.");
  const decisionIds = new Set();
  for (const [index, decision] of decisions.entries()) {
    if (!nonEmpty(decision.id) || decisionIds.has(decision.id)) errors.push("R2 decision " + index + " needs a unique id.");
    decisionIds.add(decision.id);
    if (!nonEmpty(decision.visualIntent) || !nonEmpty(decision.selector) || !nonEmpty(decision.r2EvidenceReference)) {
      errors.push("R2 decision " + (decision.id || index) + " needs visualIntent, selector and r2EvidenceReference.");
    }
    if (decision.selectorByViewport !== undefined) {
      if (!decision.selectorByViewport || typeof decision.selectorByViewport !== "object" || Array.isArray(decision.selectorByViewport)) {
        errors.push("R2 decision " + (decision.id || index) + " selectorByViewport must be an object.");
      } else {
        for (const [role, selector] of Object.entries(decision.selectorByViewport)) {
          if (!["large", "medium", "small"].includes(role) || !nonEmpty(selector)) errors.push("R2 decision " + (decision.id || index) + " has an invalid selectorByViewport entry.");
        }
      }
    }
  }
  for (const [index, deviation] of (Array.isArray(direction.deviations) ? direction.deviations : []).entries()) {
    if (!nonEmpty(deviation.change) || !nonEmpty(deviation.reason) || !nonEmpty(deviation.approvalReference) || deviation.approved !== true) {
      errors.push("R2 deviation " + index + " requires reason, exact approvalReference and approved=true.");
    }
  }

  const content = Array.isArray(contract.content) ? contract.content : [];
  if (!content.length) errors.push("At least one content-completeness requirement is required.");
  for (const [index, item] of content.entries()) {
    if (!nonEmpty(item.id) || !nonEmpty(item.selector) || !Number.isInteger(item.minimumWords) || item.minimumWords < 1) {
      errors.push("Content requirement " + index + " needs id, selector and a positive PRD-derived minimumWords.");
    }
    if (!item.readingTime || !nonEmpty(item.readingTime.selector) || !Number.isFinite(item.readingTime.wordsPerMinute) || item.readingTime.wordsPerMinute <= 0) {
      errors.push("Content requirement " + (item.id || index) + " needs a readingTime selector and positive wordsPerMinute.");
    }
  }

  for (const [index, item] of (Array.isArray(contract.assets) ? contract.assets : []).entries()) {
    if (!nonEmpty(item.id) || !nonEmpty(item.selector) || !nonEmpty(item.expectedSrc) || !nonEmpty(item.role)) {
      errors.push("Asset requirement " + index + " needs id, selector, expectedSrc and role.");
    }
    if (!item.provenance || !nonEmpty(item.provenance.sourceType) || !nonEmpty(item.provenance.description) || !nonEmpty(item.provenance.rightsBasis)) {
      errors.push("Asset " + (item.id || index) + " needs sourceType, provenance description and rightsBasis.");
    }
    if (!Number.isInteger(item.minimumWidthPx) || item.minimumWidthPx < 1 || !Number.isInteger(item.minimumHeightPx) || item.minimumHeightPx < 1) {
      errors.push("Asset " + (item.id || index) + " needs minimumWidthPx and minimumHeightPx.");
    }
    if (item.minimumIntrinsicScale !== undefined
      && (!Number.isFinite(item.minimumIntrinsicScale) || item.minimumIntrinsicScale < 1)) {
      errors.push("Asset " + (item.id || index) + " minimumIntrinsicScale must be at least 1 (intrinsic pixels per rendered CSS pixel).");
    }
    if (item.expectedSrcByViewport && typeof item.expectedSrcByViewport === "object") {
      for (const [role, source] of Object.entries(item.expectedSrcByViewport)) {
        if (!["large", "medium", "small"].includes(role) || !nonEmpty(source)) {
          errors.push("Asset " + (item.id || index) + " has an invalid expectedSrcByViewport entry.");
        }
      }
    }
    if (item.expectedObjectPosition && !nonEmpty(item.expectedObjectPosition)) {
      errors.push("Asset " + (item.id || index) + " expectedObjectPosition must be a non-empty CSS object-position value.");
    }
    if (item.expectedObjectPositionByViewport && typeof item.expectedObjectPositionByViewport === "object") {
      for (const [role, position] of Object.entries(item.expectedObjectPositionByViewport)) {
        if (!["large", "medium", "small"].includes(role) || !nonEmpty(position)) {
          errors.push("Asset " + (item.id || index) + " has an invalid expectedObjectPositionByViewport entry.");
        }
      }
    }
  }

  const ctas = Array.isArray(contract.primaryCtas) ? contract.primaryCtas : [];
  if (!ctas.length) errors.push("At least one primary CTA contract is required.");
  for (const [index, item] of ctas.entries()) {
    if (!nonEmpty(item.id) || !nonEmpty(item.selector) || !nonEmpty(item.expectedHref) || !nonEmpty(item.purpose)) {
      errors.push("Primary CTA " + index + " needs id, selector, expectedHref and purpose.");
    }
    if (item.expectedHref === "#" || item.expectedHref.toLowerCase().startsWith("javascript:")) {
      errors.push("Primary CTA " + (item.id || index) + " cannot use a placeholder or executable URL.");
    }
  }

  const review = contract.visualReview ?? {};
  if (!["NOT_REVIEWED", "COMPLETE"].includes(review.status)) errors.push("visualReview.status must be NOT_REVIEWED or COMPLETE.");
  if (!["lead_self_review", "independent_review", "operator_review"].includes(review.reviewerMode)) errors.push("visualReview.reviewerMode is invalid.");
  if (review.status === "COMPLETE") {
    if (!nonEmpty(review.reviewer) || !nonEmpty(review.reviewedAt) || !Number.isFinite(Date.parse(review.reviewedAt))) {
      errors.push("A completed visual review requires reviewer and a valid reviewedAt timestamp.");
    }
    if (review.counterfactualVerdict !== "DISTINCT") errors.push("A completed visual review requires counterfactualVerdict DISTINCT.");
    for (const dimension of REVIEW_DIMENSIONS) {
      const result = review.dimensions?.[dimension];
      if (!result || !["PASS", "FAIL", "NOT_VERIFIED", "NOT_APPLICABLE"].includes(result.status)) {
        errors.push("Visual-review dimension " + dimension + " must have an explicit disposition.");
      } else if (result.status === "PASS" && !nonEmpty(result.evidence)) {
        errors.push("Visual-review dimension " + dimension + " needs evidence for PASS.");
      } else if (result.status === "NOT_APPLICABLE" && !nonEmpty(result.reason)) {
        errors.push("Visual-review dimension " + dimension + " needs a reason for NOT_APPLICABLE.");
      }
    }
    const screenshotEvidence = Array.isArray(review.screenshotEvidence) ? review.screenshotEvidence : [];
    for (const role of ["large", "medium", "small"]) {
      if (!screenshotEvidence.some((item) => item?.role === role && nonEmpty(item.path))) {
        errors.push("A completed visual review needs a rendered screenshot path for the " + role + " viewport.");
      }
    }
  }
  return errors;
}

export async function inspectCreativeDirectionAtViewport(page, contract, viewportRole) {
  const findings = [];
  const decisions = [];
  for (const item of contract.direction.r2Decisions) {
    const selector = resolveDirectionSelector(item, viewportRole);
    const locator = page.locator(selector);
    const count = await locator.count();
    const visible = count > 0 && await locator.first().isVisible().catch(() => false);
    decisions.push({ id: item.id, viewportRole, selector, count, visible, visualIntent: item.visualIntent });
    if (!count || !visible) findings.push("R2 decision " + item.id + " is not visible at " + selector + " for " + viewportRole + " viewport.");
  }
  return { findings, decisions };
}

export async function inspectCreativePage(page, contract, baseUrl, evidenceRoot = process.cwd()) {
  const findings = [];
  const content = [];
  const assets = [];
  const ctas = [];
  const direction = [];

  for (const item of contract.content) {
    const locator = page.locator(item.selector);
    const count = await locator.count();
    if (count !== 1) {
      findings.push("Content " + item.id + " selector must match exactly one element; found " + count + ".");
      continue;
    }
    const text = (await locator.innerText()).replace(/\s+/g, " ").trim();
    const wordCount = countWords(text);
    const adequate = wordCount >= item.minimumWords;
    if (!adequate) findings.push("Content " + item.id + " has " + wordCount + " words; PRD requires at least " + item.minimumWords + ".");
    let readingTime = null;
    const labelLocator = page.locator(item.readingTime.selector);
    const labelCount = await labelLocator.count();
    if (labelCount !== 1) {
      findings.push("Reading-time label for " + item.id + " must match exactly one element.");
    } else {
      const label = (await labelLocator.innerText()).trim();
      const estimate = evaluateReadingTimeLabel(wordCount, label, item.readingTime.wordsPerMinute);
      readingTime = { label, ...estimate, wordsPerMinute: item.readingTime.wordsPerMinute };
      if (!estimate.accurate) findings.push("Reading-time claim for " + item.id + " is " + label + "; computed estimate is " + estimate.expectedMinutes + " minute(s) for " + wordCount + " words.");
    }
    content.push({ id: item.id, selector: item.selector, wordCount, minimumWords: item.minimumWords, minimumMet: adequate, readingTime });
  }


  for (const item of contract.primaryCtas) {
    const locator = page.locator(item.selector);
    const count = await locator.count();
    if (count !== 1) {
      findings.push("Primary CTA " + item.id + " selector must match exactly one element; found " + count + ".");
      continue;
    }
    const observed = await locator.evaluate((element) => ({
      tagName: element.tagName.toLowerCase(),
      href: element.getAttribute("href"),
      accessibleName: element.getAttribute("aria-label") || (element.innerText || "").trim(),
      visible: Boolean(element.getClientRects().length) && getComputedStyle(element).visibility !== "hidden",
    }));
    const hrefMatches = observed.href === item.expectedHref;
    if (!observed.visible) findings.push("Primary CTA " + item.id + " is not visible.");
    if (!observed.accessibleName) findings.push("Primary CTA " + item.id + " has no accessible name.");
    if (!hrefMatches) findings.push("Primary CTA " + item.id + " points to " + observed.href + "; expected " + item.expectedHref + ".");
    if (observed.tagName !== "a") findings.push("Primary CTA " + item.id + " must be an anchor with an explicit destination in this static-site contract.");
    let journeyVerified = false;
    if (hrefMatches && item.expectedHref.startsWith("#")) {
      const exists = await page.evaluate((hash) => Boolean(document.getElementById(hash.slice(1))), item.expectedHref);
      if (!exists) findings.push("Primary CTA " + item.id + " target " + item.expectedHref + " does not exist.");
      else {
        await locator.click();
        const actualHash = await page.evaluate(() => location.hash);
        journeyVerified = actualHash === item.expectedHref;
        if (!journeyVerified) findings.push("Primary CTA " + item.id + " did not navigate to " + item.expectedHref + ".");
        await page.evaluate(() => history.replaceState(null, "", location.pathname + location.search));
      }
    }
    ctas.push({ id: item.id, purpose: item.purpose, expectedHref: item.expectedHref, observed, hrefMatches, journeyVerified });
  }

  const reviewBlockers = [];
  const reviewFailures = [];
  if (contract.direction.counterfactualVerdict === "TOO_INTERCHANGEABLE") {
    findings.push("The visual fingerprint is TOO_INTERCHANGEABLE; revise the direction and render again before operator review.");
  } else if (contract.direction.counterfactualVerdict !== "DISTINCT") {
    reviewBlockers.push("The visual fingerprint remains NOT_VERIFIED pending rendered counterfactual review.");
  }
  const review = contract.visualReview;
  if (review.status !== "COMPLETE") {
    reviewBlockers.push("Lead's rendered creative review has not been completed.");
  } else {
    if (review.counterfactualVerdict !== "DISTINCT") reviewBlockers.push("Visual fingerprint is not DISTINCT.");
    for (const dimension of REVIEW_DIMENSIONS) {
      const status = review.dimensions?.[dimension]?.status;
      if (status === "FAIL") reviewFailures.push("Visual-review dimension " + dimension + " failed.");
      else if (status !== "PASS" && status !== "NOT_APPLICABLE") reviewBlockers.push("Visual-review dimension " + dimension + " is " + (status || "missing") + ".");
    }
    for (const evidence of review.screenshotEvidence ?? []) {
      try { await access(resolve(evidenceRoot, evidence.path)); }
      catch { reviewBlockers.push("Reviewed screenshot evidence does not exist: " + evidence.path); }
    }
    for (const dimension of REVIEW_DIMENSIONS) {
      const item = review.dimensions?.[dimension];
      if (!item || item.status !== "PASS") continue;
      const evidencePaths = Array.isArray(item.evidence) ? item.evidence : [item.evidence];
      for (const evidencePath of evidencePaths) {
        try { await access(resolve(evidenceRoot, evidencePath)); }
        catch { reviewBlockers.push("Evidence for " + dimension + " does not exist: " + evidencePath); }
      }
    }
  }
  return { findings, reviewBlockers, reviewFailures, direction, content, assets, ctas };
}

export async function inspectCreativeAssetsAtViewport(page, contract, baseUrl, viewportRole) {
  const findings = [];
  const assets = [];
  for (const item of contract.assets ?? []) {
    const locator = page.locator(item.selector);
    const count = await locator.count();
    if (count !== 1) {
      findings.push("Asset " + item.id + " selector must match exactly one element at " + viewportRole + "; found " + count + ".");
      continue;
    }
    await locator.evaluate((element) => element instanceof HTMLImageElement ? element.decode().catch(() => undefined) : undefined);
    const observation = await locator.evaluate((element) => {
      if (element instanceof HTMLImageElement) {
        return {
          tagName: "img", srcAttribute: element.getAttribute("src"), currentSrc: element.currentSrc,
          alt: element.getAttribute("alt"), complete: element.complete,
          naturalWidth: element.naturalWidth, naturalHeight: element.naturalHeight,
          renderedWidth: element.getBoundingClientRect().width,
          renderedHeight: element.getBoundingClientRect().height,
          objectPosition: getComputedStyle(element).objectPosition, objectFit: getComputedStyle(element).objectFit,
        };
      }
      return { tagName: element.tagName.toLowerCase(), backgroundImage: getComputedStyle(element).backgroundImage };
    });
    const expectedSrc = item.expectedSrcByViewport?.[viewportRole] ?? item.expectedSrc;
    const actualUrl = observation.currentSrc || observation.srcAttribute || "";
    const sourceMatches = assetSourceMatches(actualUrl, expectedSrc, baseUrl);
    const loaded = observation.tagName === "img" && observation.complete
      && observation.naturalWidth > 0 && observation.naturalHeight > 0;
    const dimensionsPass = loaded && meetsMinimumNaturalDimensions(
      observation.naturalWidth, observation.naturalHeight, item.minimumWidthPx, item.minimumHeightPx,
    );
    const intrinsicScale = observation.tagName === "img"
      ? calculateIntrinsicScale(observation.naturalWidth, observation.naturalHeight, observation.renderedWidth, observation.renderedHeight)
      : null;
    const minimumIntrinsicScale = item.minimumIntrinsicScale ?? null;
    const intrinsicScalePass = minimumIntrinsicScale === null
      || (intrinsicScale !== null && intrinsicScale >= minimumIntrinsicScale);
    const hasAlt = typeof observation.alt === "string" && observation.alt.trim().length > 0;
    const expectedPosition = item.expectedObjectPositionByViewport?.[viewportRole] ?? item.expectedObjectPosition;
    const positionMatches = !expectedPosition || observation.objectPosition === expectedPosition;
    if (!sourceMatches) findings.push("Asset " + item.id + " at " + viewportRole + " does not match the approved source " + expectedSrc + ".");
    if (!loaded) findings.push("Asset " + item.id + " at " + viewportRole + " did not load as an image with non-zero intrinsic dimensions.");
    else if (!dimensionsPass) {
      findings.push("Asset " + item.id + " at " + viewportRole + " has intrinsic dimensions "
        + observation.naturalWidth + "x" + observation.naturalHeight + "; minimum required is "
        + item.minimumWidthPx + "x" + item.minimumHeightPx + ".");
    }
    if (!intrinsicScalePass) {
      const measured = intrinsicScale === null ? "unavailable" : intrinsicScale.toFixed(2) + "x";
      findings.push("Asset " + item.id + " at " + viewportRole + " is undersampled: intrinsic/rendered scale " + measured + " is below the required " + minimumIntrinsicScale.toFixed(2) + "x.");
    }
    if (!hasAlt) findings.push("Asset " + item.id + " at " + viewportRole + " is missing useful alt text.");
    if (!positionMatches) findings.push("Asset " + item.id + " at " + viewportRole + " has object-position " + observation.objectPosition + "; expected " + expectedPosition + ".");
    assets.push({
      id: item.id, role: item.role, viewportRole, expectedSrc, sourceMatches, loaded, hasAlt,
      minimumIntrinsicScale, intrinsicScale, intrinsicScalePass, dimensionsPass,
      expectedPosition, positionMatches, observation, provenance: item.provenance,
    });
  }
  return { findings, assets };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const contract = JSON.parse(await readFile(options.contract, "utf8"));
  const contractErrors = validateCreativeContract(contract);
  if (contractErrors.length) {
    console.error(JSON.stringify({ disposition: "CONTRACT_INVALID", errors: contractErrors }, null, 2));
    process.exitCode = 2;
    return;
  }
  const base = new URL(options.url);
  const target = new URL(contract.route, base);
  if (target.origin !== base.origin) throw new Error("Contract route must stay on the supplied site origin.");
  const browser = await chromium.launch({ headless: true });
  const contractRoot = dirname(options.contract);
  const criticalGateEvidence = await inspectCriticalGateEvidence(contract.criticalGates, contractRoot);
  const criticalGateResult = resolveCriticalGateDisposition(contract.criticalGates, criticalGateEvidence);
  const report = {
    generatedAt: new Date().toISOString(), projectId: contract.projectId, prdVersion: contract.prdVersion,
    approvedDirection: contract.approvedDirection, url: target.href, browser: browser.version(),
    viewports: [], results: null, reviewBlockers: [], disposition: "NOT_VERIFIED",
    creativeDisposition: "NOT_VERIFIED",
    criticalGateDisposition: criticalGateResult.status,
    criticalGates: {
      summary: criticalGateResult,
      evidenceReferenceCheck: {
        checkedCount: criticalGateEvidence.checkedCount,
        missing: criticalGateEvidence.missing,
        outsideRoot: criticalGateEvidence.outsideRoot,
        note: "Only project-relative file existence and path containment are checked. Evidence meaning, truth, provenance, legality and human inspection are not automated.",
      },
    },
    note: "This gate validates measurable content, asset, CTA and R2 traceability contracts plus six non-compensatory hard gates. Human creative judgment remains a separate mandatory review; no weighted or aggregate design score is produced.",
  };
  const screenshotDirectory = options.screenshotDirectory ?? resolve(contractRoot, "evidence/creative-review");
  await mkdir(screenshotDirectory, { recursive: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const consoleErrors = [];
    const pageErrors = [];
    const failedRequests = [];
    page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("requestfailed", (request) => failedRequests.push({ url: request.url(), error: request.failure()?.errorText ?? "failed" }));
    const response = await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: 30000 });
    if (!response || response.status() >= 400) throw new Error("Candidate route failed: " + (response?.status() ?? "no response"));
    await page.evaluate(async () => {
      const images = Array.from(document.images);
      images.forEach((image) => { image.loading = "eager"; });
      await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
      await Promise.race([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise((done) => setTimeout(done, 5000)),
      ]);
    });
    const results = await inspectCreativePage(page, contract, target.href, contractRoot);
    results.mediaByViewport = {};
    results.directionByViewport = {};
    results.direction = [];
    for (const viewport of contract.viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.evaluate(async () => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        await Promise.all(Array.from(document.images).map((image) => image.decode().catch(() => undefined)));
      });
      const directionAtViewport = await inspectCreativeDirectionAtViewport(page, contract, viewport.role);
      results.findings.push(...directionAtViewport.findings);
      results.directionByViewport[viewport.role] = directionAtViewport.decisions;
      results.direction.push(...directionAtViewport.decisions);
      const media = await inspectCreativeAssetsAtViewport(page, contract, target.href, viewport.role);
      results.findings.push(...media.findings);
      results.mediaByViewport[viewport.role] = media.assets;
      const screenshot = resolve(screenshotDirectory, viewport.role + "-" + viewport.width + "x" + viewport.height + ".png");
      await page.screenshot({ path: screenshot, fullPage: true, animations: "disabled" });
      report.viewports.push({ ...viewport, screenshot });
    }
    report.browserErrors = { consoleErrors, pageErrors, failedRequests };
    if (consoleErrors.length || pageErrors.length || failedRequests.length) {
      results.findings.push("Browser/runtime/network errors were observed.");
    }
    report.results = results;
    report.reviewBlockers = results.reviewBlockers;
    report.creativeDisposition = resolveCreativeDisposition({ ...results, directionVerdict: contract.direction.counterfactualVerdict });
    report.disposition = resolveOverallCreativeDisposition(report.creativeDisposition, report.criticalGateDisposition);
  } finally {
    await browser.close();
  }
  await mkdir(dirname(options.output), { recursive: true });
  await writeFile(options.output, JSON.stringify(report, null, 2), "utf8");
  console.log(JSON.stringify({
    output: options.output,
    disposition: report.disposition,
    creativeDisposition: report.creativeDisposition,
    criticalGateDisposition: report.criticalGateDisposition,
    criticalGates: report.criticalGates.summary.gateSummary,
    technicalFindings: report.results?.findings ?? [],
    reviewFailures: report.results?.reviewFailures ?? [],
    reviewBlockers: report.reviewBlockers,
    screenshots: report.viewports.map((item) => item.screenshot),
  }, null, 2));
  process.exitCode = creativeContractExitCode(report.disposition, options.captureOnly);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
