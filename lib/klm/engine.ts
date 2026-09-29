import type {
  CalculateKLMInput,
  KLMEngine,
  KLMOperatorBreakdownEntry,
  KLMOperatorCode,
  KLMResult,
} from "./types";

/**
 * Generic labels for the breakdown table — distinct from the
 * per-step labels inside a KLMSequence (e.g. "Point to Login menu
 * item"), which describe what a specific step represents. These
 * describe the operator category itself, matching
 * docs/klm-methodology.md §2.
 */
const OPERATOR_CATEGORY_LABEL: Record<Exclude<KLMOperatorCode, "R">, string> = {
  M: "Mental preparation",
  P: "Pointing",
  B: "Button press",
  K: "Keystroke",
  H: "Homing",
};

/** Fixed, documented order for the breakdown table — matches the
 * order operators are introduced in docs/klm-methodology.md §2. */
const BREAKDOWN_ORDER: Exclude<KLMOperatorCode, "R">[] = ["M", "P", "B", "H", "K"];

/**
 * Pure KLM calculation: (sequence, parameter set, optional measured
 * R) -> KLMResult. No React, no DOM, no sessionStorage, no
 * performance.now() — every timestamp/measurement this function uses
 * is an input, never something it reads itself. Deterministic: the
 * same input always produces the same output. Does not mutate its
 * input (builds new arrays/objects throughout).
 *
 * Per docs/klm-methodology.md §6/§9/§11, this computes ONLY the
 * idealized baseline — it has no concept of errors, corrections,
 * off-task actions, or retries, and cannot be made to add time for
 * them, because nothing about those concepts is represented in
 * KLMSequence or KLMParameterSet in the first place.
 */
export const calculateKLM: KLMEngine = (input: CalculateKLMInput): KLMResult => {
  const { sequence, parameterSet, measuredResponseTimeMs = null } = input;

  // Aggregate by operator code — the "sequence -> operator counts"
  // step in the traceability chain (docs/klm-methodology.md §9).
  const countsByCode = new Map<KLMOperatorCode, number>();
  for (const operator of sequence.operators) {
    if (operator.code === "R") {
      // R must never be a step in a researcher-authored sequence —
      // it is measured per trial, not modeled. A sequence containing
      // it is a caller bug, not something to silently sum.
      throw new Error(
        'A KLMSequence must not contain an "R" operator — R is measured separately. See docs/klm-methodology.md §7.'
      );
    }
    countsByCode.set(operator.code, (countsByCode.get(operator.code) ?? 0) + operator.count);
  }

  const breakdown: KLMOperatorBreakdownEntry[] = [];
  let predictedExecutionTimeMs = 0;

  for (const code of BREAKDOWN_ORDER) {
    const count = countsByCode.get(code);
    if (!count) continue; // operator not used in this sequence — omit, don't show a zero row

    const unitTimeMs = parameterSet.operatorTimesMs[code];
    if (unitTimeMs === undefined) {
      throw new Error(
        `Parameter set "${parameterSet.id}" has no operator time for "${code}", but the sequence uses it ${count} time(s).`
      );
    }

    const subtotalMs = count * unitTimeMs;
    predictedExecutionTimeMs += subtotalMs;
    breakdown.push({
      code,
      label: OPERATOR_CATEGORY_LABEL[code],
      count,
      unitTimeMs,
      subtotalMs,
    });
  }

  return {
    sequence,
    parameterSetId: parameterSet.id,
    predictedExecutionTimeMs,
    measuredResponseTimeMs,
    breakdown,
    assumptions: [
      "This is a baseline prediction for an idealized, error-free routine user executing the researcher-authored method in docs/klm-methodology.md \u00a74 — not a measurement of any individual participant's cognition.",
      "predictedExecutionTimeMs excludes system response time (R); see measuredResponseTimeMs, reported separately.",
      "Validation errors, corrections, off-task actions, and cancellations are observed deviations and are never added to this baseline — see docs/klm-methodology.md \u00a76/\u00a79/\u00a711.",
    ],
  };
};
