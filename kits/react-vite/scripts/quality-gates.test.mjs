import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { join, relative } from "node:path";
import { tmpdir } from "node:os";

import {
  REQUIRED_CRITICAL_GATES,
  inspectCriticalGateEvidence,
  resolveCriticalGateDisposition,
  resolveOverallCreativeDisposition,
  validateCriticalGates,
} from "./quality-gates.mjs";

const gateFixture = () => REQUIRED_CRITICAL_GATES.map((gate) => ({
  gate,
  status: "PASS",
  rationale: "Inspected against the exact candidate and approved scope.",
  evidence: ["evidence/" + gate + ".md"],
}));

const verifiedEvidence = (gates) => ({
  rootAvailable: true,
  checkedCount: gates.reduce((sum, gate) => sum + gate.evidence.length, 0),
  missing: [],
  outsideRoot: [],
});

test("requires exactly the six canonical non-compensatory hard gates", () => {
  const gates = gateFixture();
  assert.deepEqual(validateCriticalGates(gates), []);
  assert.equal(validateCriticalGates(gates.slice(1)).some((item) => item.includes("must appear exactly once")), true);

  const duplicate = [...gates, structuredClone(gates[0])];
  assert.equal(validateCriticalGates(duplicate).some((item) => item.includes("must appear exactly once")), true);

  const unknown = [...gates.slice(0, 5), { ...gates[5], gate: "weighted_score" }];
  assert.equal(validateCriticalGates(unknown).some((item) => item.includes("Unknown critical gate")), true);
});

test("a critical BLOCKED or FAIL gate overrides positive evidence in every other gate", () => {
  for (const status of ["FAIL", "BLOCKED"]) {
    const gates = gateFixture();
    gates.find((item) => item.gate === "primary_task").status = status;
    const result = resolveCriticalGateDisposition(gates);
    assert.equal(result.status, "BLOCKED");
    assert.match(result.note, /cannot be offset/);
  }
});

test("a NOT_VERIFIED hard gate prevents a pass", () => {
  const gates = gateFixture();
  gates.find((item) => item.gate === "security_privacy").status = "NOT_VERIFIED";
  gates.find((item) => item.gate === "security_privacy").evidence = [];
  assert.equal(resolveCriticalGateDisposition(gates).status, "NOT_VERIFIED");
});

test("NOT_APPLICABLE requires outside-scope rationale and evidence", () => {
  const gates = gateFixture();
  const gate = gates.find((item) => item.gate === "rights");
  gate.status = "NOT_APPLICABLE";
  gate.scopeReason = "No third-party assets or code are present in this isolated fixture.";
  gate.evidence = ["evidence/rights-scope.md"];
  assert.deepEqual(validateCriticalGates(gates), []);
  assert.equal(resolveCriticalGateDisposition(gates, verifiedEvidence(gates)).status, "PASS");

  delete gate.scopeReason;
  assert.ok(validateCriticalGates(gates).some((item) => item.includes("outside scope")));
});

test("WAIVED requires exact operator approval and remains WAIVED, never PASS", () => {
  const gates = gateFixture();
  const gate = gates.find((item) => item.gate === "responsive");
  gate.status = "WAIVED";
  gate.operatorApprovalReference = "brief-approval-2026-11-30";
  gate.residualRisk = "A legacy tablet navigation edge remains outside this scoped release.";
  assert.deepEqual(validateCriticalGates(gates), []);
  assert.equal(resolveCriticalGateDisposition(gates, verifiedEvidence(gates)).status, "WAIVED");
  assert.equal(resolveOverallCreativeDisposition("READY_FOR_OPERATOR_REVIEW", "WAIVED"), "REVIEW_WITH_WAIVERS");
});

test("missing evidence paths make a declared PASS NOT_VERIFIED", async () => {
  const gates = gateFixture();
  const root = await mkdtemp(join(tmpdir(), "ades-gates-"));
  try {
    const result = await inspectCriticalGateEvidence(gates, root);
    assert.equal(result.rootAvailable, true);
    assert.equal(result.missing.length, 6);
    assert.equal(resolveCriticalGateDisposition(gates, result).status, "NOT_VERIFIED");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("evidence references must resolve to files inside the project root", async () => {
  const root = await mkdtemp(join(tmpdir(), "ades-gates-"));
  const outside = await mkdtemp(join(tmpdir(), "ades-outside-"));
  try {
    await mkdir(join(root, "evidence"), { recursive: true });
    for (const gate of REQUIRED_CRITICAL_GATES) {
      await writeFile(join(root, "evidence", gate + ".md"), "inspected evidence\n", "utf8");
    }
    const outsideEvidencePath = join(outside, "outside.md");
    await writeFile(outsideEvidencePath, "outside evidence\n", "utf8");
    const gates = gateFixture();
    const complete = await inspectCriticalGateEvidence(gates, root);
    assert.equal(complete.checkedCount, 6);
    assert.equal(complete.missing.length, 0);
    assert.equal(resolveCriticalGateDisposition(gates, complete).status, "PASS");

    const traversal = gateFixture();
    traversal[0].evidence = [relative(root, outsideEvidencePath)];
    const escaped = await inspectCriticalGateEvidence(traversal, root);
    assert.equal(escaped.outsideRoot.length, 1);
    assert.equal(resolveCriticalGateDisposition(traversal, escaped).status, "NOT_VERIFIED");
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test("missing evidence inspection cannot promote six declared PASS gates", () => {
  assert.equal(resolveCriticalGateDisposition(gateFixture()).status, "NOT_VERIFIED");
});

test("partial evidence checks cannot promote unchecked references to PASS", () => {
  const gates = gateFixture();
  const partial = { rootAvailable: true, checkedCount: 1, missing: [], outsideRoot: [] };
  assert.equal(resolveCriticalGateDisposition(gates, partial).status, "NOT_VERIFIED");
});

test("waivers cannot hide a separate creative failure or incomplete human review", () => {
  assert.equal(resolveOverallCreativeDisposition("CORRECTION_REQUIRED", "WAIVED"), "CORRECTION_REQUIRED");
  assert.equal(resolveOverallCreativeDisposition("CREATIVE_REVIEW_REQUIRED", "WAIVED"), "CREATIVE_REVIEW_REQUIRED");
});

test("hard gates override creative readiness and leave human review as a separate control", () => {
  assert.equal(resolveOverallCreativeDisposition("READY_FOR_OPERATOR_REVIEW", "BLOCKED"), "BLOCKED");
  assert.equal(resolveOverallCreativeDisposition("READY_FOR_OPERATOR_REVIEW", "NOT_VERIFIED"), "NOT_VERIFIED");
  assert.equal(resolveOverallCreativeDisposition("CREATIVE_REVIEW_REQUIRED", "PASS"), "CREATIVE_REVIEW_REQUIRED");
  assert.equal(resolveOverallCreativeDisposition("READY_FOR_OPERATOR_REVIEW", "PASS"), "READY_FOR_OPERATOR_REVIEW");
});
