#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, relative, resolve } from "node:path";

const root = process.cwd();
const manifestPath = resolve("docs/reference-intelligence/business-site-render-manifest-2026-12-04.json");
const inspectorPath = resolve("scripts/reference-inspector.mjs");
const outputRoot = resolve("artifacts/business-reference-render/2026-12-04");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const batchSize = manifest.method.maximum_urls_per_batch;

if (!existsSync(inspectorPath)) throw new Error("Missing reference-inspector.mjs");
if (!Array.isArray(manifest.sites) || manifest.sites.length !== 20) throw new Error("Expected exactly 20 sites");
if (manifest.sites.some(site => !site.id || !site.url.startsWith("https://"))) throw new Error("Invalid site ID or non-HTTPS URL");
if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 5) throw new Error("Inspector batch size must be 1–5");

mkdirSync(outputRoot, { recursive: true });
const siteResults = [];
const missingBatchOutputs = [];

for (let start = 0; start < manifest.sites.length; start += batchSize) {
  const batch = manifest.sites.slice(start, start + batchSize);
  const batchName = "batch-" + String(Math.floor(start / batchSize) + 1).padStart(2, "0");
  const batchDir = join(outputRoot, batchName);
  mkdirSync(batchDir, { recursive: true });
  const args = [inspectorPath, ...batch.map(site => site.url), "--render", "--out", batchDir];
  const child = spawnSync(process.execPath, args, { cwd: root, encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
  if (child.error) throw child.error;
  if (child.stdout) process.stdout.write(child.stdout);
  if (child.stderr) process.stderr.write(child.stderr);

  const referencesPath = join(batchDir, "references.json");
  if (!existsSync(referencesPath)) {
    missingBatchOutputs.push({ batch: batchName, message: child.stderr || "Inspector produced no references.json" });
    for (const site of batch) siteResults.push({ ...site, captureStatus: "capture-run-failed", inspectorExitCode: child.status, viewports: [] });
    continue;
  }
  const captured = JSON.parse(readFileSync(referencesPath, "utf8"));
  const byUrl = new Map((captured.references || []).map(item => [item.url, item]));
  for (const site of batch) {
    const item = byUrl.get(site.url);
    if (!item) {
      siteResults.push({ ...site, captureStatus: "missing-reference-result", inspectorExitCode: child.status, viewports: [] });
      continue;
    }
    const viewports = (item.observableEvidence || []).map(evidence => ({
      ...evidence,
      screenshot: evidence.screenshot ? relative(outputRoot, evidence.screenshot).replaceAll("\\\\", "/") : null
    }));
    siteResults.push({
      ...site,
      captureStatus: item.status,
      inspectorExitCode: child.status,
      errors: item.errors || [],
      interpretation: item.interpretation,
      rights: item.rights,
      viewports
    });
  }
}

const usableViewports = siteResults.reduce((n, site) => n + site.viewports.filter(v => v.pageStatus?.status === "usable").length, 0);
const usableSites = siteResults.filter(site => site.captureStatus === "captured" && site.viewports.length === 2 && site.viewports.every(v => v.pageStatus?.status === "usable")).length;
const statusCounts = siteResults.reduce((counts, site) => { counts[site.captureStatus] = (counts[site.captureStatus] || 0) + 1; return counts; }, {});
const summary = {
  auditDate: manifest.audit_date,
  method: manifest.method,
  expectedSites: 20,
  returnedSites: siteResults.length,
  usableSites,
  usableViewportPages: usableViewports,
  expectedViewportPages: 40,
  statusCounts,
  missingBatchOutputs,
  sites: siteResults,
  warning: "A page capture is not full-site QA. It does not prove forms, booking, checkout, accessibility conformance, business facts, rights or every responsive state. Human visual interpretation and pattern promotion remain separate."
};

writeFileSync(join(outputRoot, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
writeFileSync(join(outputRoot, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
writeFileSync(join(outputRoot, "README.md"), [
  "# ADES Business Reference Render Capture",
  "",
  "Capture date: " + manifest.audit_date,
  "",
  "- Sites in manifest: 20",
  "- Sites usable at both viewports: " + usableSites,
  "- Usable viewport pages: " + usableViewports + "/40",
  "- Status counts: " + JSON.stringify(statusCounts),
  "",
  "Each successful site has a desktop (1440×1000) and mobile (390×844) screenshot. See summary.json for page status, captured facts, patternObservations and screenshot paths.",
  "",
  "This is a page-level snapshot, not full site QA. No form, booking, checkout, login or payment interaction was executed. A challenge/interstitial page is preserved as blocked, not counted as inspected. No CAPTCHA, paywall, authentication or anti-bot mechanism was bypassed.",
  "",
  "Do not promote a visual pattern from this capture without human inspection of its screenshots and relevant interaction/source evidence. DOM measurements are rule-based observations, not semantic design judgments."
].join("\n") + "\n");

console.log("\n=== BUSINESS REFERENCE CAPTURE SUMMARY ===");
console.log("Sites usable at both widths: " + usableSites + "/20");
console.log("Usable viewport pages: " + usableViewports + "/40");
console.log("Status: " + JSON.stringify(statusCounts));
console.log("Evidence: " + outputRoot);
if (missingBatchOutputs.length) {
  console.error(missingBatchOutputs.length + " capture batch(es) produced no machine-readable output.");
  process.exitCode = 1;
}
