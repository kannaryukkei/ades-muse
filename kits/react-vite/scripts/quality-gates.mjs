import { access, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

export const REQUIRED_CRITICAL_GATES = Object.freeze([
  "truth_and_claims",
  "primary_task",
  "responsive",
  "accessibility",
  "security_privacy",
  "rights",
]);

const VALID_STATUSES = new Set([
  "PASS",
  "FAIL",
  "BLOCKED",
  "NOT_VERIFIED",
  "NOT_APPLICABLE",
  "WAIVED",
]);

const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0;

/**
 * Validates the six non-compensatory gates adopted from the Advanced experiment.
 * It deliberately does not calculate or accept a weighted quality score.
 */
export function validateCriticalGates(gates) {
  const errors = [];
  if (!Array.isArray(gates)) {
    return ["criticalGates must be an array containing all six required gates."];
  }

  const counts = new Map();
  for (const gate of gates) {
    if (!gate || typeof gate !== "object" || Array.isArray(gate)) {
      errors.push("Each critical gate must be an object.");
      continue;
    }
    if (!nonEmpty(gate.gate)) {
      errors.push("Each critical gate requires a gate id.");
      continue;
    }
    counts.set(gate.gate, (counts.get(gate.gate) ?? 0) + 1);
  }

  for (const id of REQUIRED_CRITICAL_GATES) {
    if (counts.get(id) !== 1) errors.push("Critical gate " + id + " must appear exactly once.");
  }
  for (const id of counts.keys()) {
    if (!REQUIRED_CRITICAL_GATES.includes(id)) errors.push("Unknown critical gate: " + id);
  }

  for (const gate of gates) {
    if (!gate || typeof gate !== "object" || Array.isArray(gate)) continue;
    const id = nonEmpty(gate.gate) ? gate.gate : "unknown";
    if (!VALID_STATUSES.has(gate.status)) {
      errors.push(id + ": status must be PASS, FAIL, BLOCKED, NOT_VERIFIED, NOT_APPLICABLE or WAIVED.");
    }
    if (!nonEmpty(gate.rationale) || gate.rationale.trim().length < 10) {
      errors.push(id + ": a rationale of at least 10 characters is required.");
    }
    if (!Array.isArray(gate.evidence) || gate.evidence.some((item) => !nonEmpty(item))) {
      errors.push(id + ": evidence must be an array of non-empty project-relative file paths.");
      continue;
    }

    if (["PASS", "FAIL", "BLOCKED"].includes(gate.status) && gate.evidence.length === 0) {
      errors.push(id + ": " + gate.status + " requires at least one evidence file.");
    }
    if (gate.status === "NOT_APPLICABLE") {
      if (!nonEmpty(gate.scopeReason) || gate.scopeReason.trim().length < 10) {
        errors.push(id + ": NOT_APPLICABLE requires a reason proving the gate is outside scope.");
      }
      if (gate.evidence.length === 0) {
        errors.push(id + ": NOT_APPLICABLE requires evidence supporting the scope exclusion.");
      }
    }
    if (gate.status === "WAIVED") {
      if (!nonEmpty(gate.operatorApprovalReference)) {
        errors.push(id + ": WAIVED requires an exact operatorApprovalReference.");
      }
      if (!nonEmpty(gate.residualRisk)) {
        errors.push(id + ": WAIVED requires an explicit residualRisk statement.");
      }
      if (gate.evidence.length === 0) {
        errors.push(id + ": WAIVED requires evidence of the exception and approval.");
      }
    }
  }

  return errors;
}

/**
 * Checks that declared evidence files exist under the candidate project root.
 * This is path/existence verification only; it does not verify the evidence's
 * meaning, factual truth, rights, or whether a human actually inspected it.
 */
export async function inspectCriticalGateEvidence(gates, evidenceRoot) {
  const checked = [];
  const missing = [];
  const outsideRoot = [];

  let rootReal;
  try {
    rootReal = await realpath(evidenceRoot);
  } catch {
    return {
      checkedCount: 0,
      missing: [],
      outsideRoot: [],
      rootAvailable: false,
    };
  }

  for (const gate of Array.isArray(gates) ? gates : []) {
    if (!gate || !Array.isArray(gate.evidence)) continue;
    for (const reference of gate.evidence) {
      if (!nonEmpty(reference)) continue;
      if (isAbsolute(reference)) {
        outsideRoot.push({ gate: gate.gate, reference });
        continue;
      }

      try {
        const evidenceReal = await realpath(resolve(rootReal, reference));
        const pathFromRoot = relative(rootReal, evidenceReal);
        if (pathFromRoot === ".." || pathFromRoot.startsWith(".." + sep) || isAbsolute(pathFromRoot)) {
          outsideRoot.push({ gate: gate.gate, reference });
          continue;
        }
        const evidenceStat = await stat(evidenceReal);
        if (!evidenceStat.isFile()) {
          outsideRoot.push({ gate: gate.gate, reference, reason: "Evidence reference does not resolve to a regular file." });
          continue;
        }
        await access(evidenceReal);
        checked.push({ gate: gate.gate, reference, exists: true });
      } catch {
        missing.push({ gate: gate.gate, reference });
      }
    }
  }

  return {
    checkedCount: checked.length,
    checked,
    missing,
    outsideRoot,
    rootAvailable: true,
  };
}

/**
 * Resolves hard gates without averaging them into creative or technical scores.
 * A failure/blocker overrides every positive finding. Missing evidence cannot
 * be promoted to PASS. A waiver remains WAIVED and never becomes PASS.
 */
export function resolveCriticalGateDisposition(gates, evidenceCheck = {}) {
  const errors = validateCriticalGates(gates);
  if (errors.length) {
    return { status: "NOT_VERIFIED", valid: false, errors, gateSummary: {} };
  }

  const gateSummary = Object.fromEntries(gates.map((gate) => [gate.gate, gate.status]));
  const pathProblems = [
    ...(Array.isArray(evidenceCheck.missing) ? evidenceCheck.missing : []),
    ...(Array.isArray(evidenceCheck.outsideRoot) ? evidenceCheck.outsideRoot : []),
  ];
  const expectedEvidenceCount = gates.reduce(
    (total, gate) => total + (Array.isArray(gate.evidence) ? gate.evidence.length : 0),
    0
  );
  const evidenceCheckComplete = evidenceCheck.rootAvailable === true &&
    Number.isInteger(evidenceCheck.checkedCount) &&
    evidenceCheck.checkedCount === expectedEvidenceCount &&
    pathProblems.length === 0;

  if (gates.some((gate) => gate.status === "FAIL" || gate.status === "BLOCKED")) {
    return {
      status: "BLOCKED",
      valid: true,
      gateSummary,
      pathProblems,
      note: "A critical hard-gate failure cannot be offset by positive creative or technical findings.",
    };
  }

  if (
    gates.some((gate) => gate.status === "NOT_VERIFIED") ||
    !evidenceCheckComplete
  ) {
    return {
      status: "NOT_VERIFIED",
      valid: true,
      gateSummary,
      pathProblems,
      note: "Missing or unverified hard-gate evidence prevents an acceptance claim.",
    };
  }

  if (gates.some((gate) => gate.status === "WAIVED")) {
    return {
      status: "WAIVED",
      valid: true,
      gateSummary,
      pathProblems,
      waivers: gates.filter((gate) => gate.status === "WAIVED").map((gate) => ({
        gate: gate.gate,
        operatorApprovalReference: gate.operatorApprovalReference,
        residualRisk: gate.residualRisk,
      })),
      note: "An explicitly approved waiver remains an exception; it is never reported as PASS.",
    };
  }

  return {
    status: "PASS",
    valid: true,
    gateSummary,
    pathProblems,
    notApplicable: gates.filter((gate) => gate.status === "NOT_APPLICABLE").map((gate) => ({
      gate: gate.gate,
      scopeReason: gate.scopeReason,
    })),
    note: "All six required hard gates are PASS or evidence-backed NOT_APPLICABLE. Evidence meaning and provenance still require human review.",
  };
}

/**
 * Combines the hard-gate outcome with the independent human/creative review.
 * Human creative review remains a separate required control.
 */
export function resolveOverallCreativeDisposition(creativeDisposition, hardGateDisposition) {
  if (hardGateDisposition === "BLOCKED") return "BLOCKED";
  if (hardGateDisposition === "NOT_VERIFIED") return "NOT_VERIFIED";

  // A waiver is not permission to ignore a separate creative failure or
  // incomplete human review. Preserve those dispositions ahead of the waiver.
  if (["CORRECTION_REQUIRED", "BLOCKED", "NOT_VERIFIED"].includes(creativeDisposition)) {
    return creativeDisposition;
  }
  if (hardGateDisposition === "WAIVED") {
    return creativeDisposition === "READY_FOR_OPERATOR_REVIEW"
      ? "REVIEW_WITH_WAIVERS"
      : creativeDisposition;
  }
  return creativeDisposition;
}
