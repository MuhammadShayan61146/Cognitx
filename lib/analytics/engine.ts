import type { Trial, ExperimentEvent, AnalysisResult } from "@/types/domain";
import type { KLMResult } from "@/lib/klm";
import type { ComputeAnalysisResult } from "./types";

/** Click targets considered off-task for the Login Task — anything a
 * participant clicks that isn't part of the modeled path (menu:login,
 * the two fields, button:submit). Revisiting Home mid-task is also
 * off-task, since the modeled method never returns there. This is a
 * descriptive classification of already-captured `target` strings
 * (Phase G) — it adds no new instrumentation. */
const OFF_TASK_CLICK_TARGETS = new Set(["menu:home", "menu:settings", "menu:help"]);

/**
 * Compares one trial's observed performance against a KLM baseline
 * prediction. Pure: no React, DOM, sessionStorage, or
 * `performance.now()` — every value used is already present on the
 * `Trial`/`KLMResult` passed in. Does not mutate either input.
 * Deterministic: the same (trial, klmResult) always produces the same
 * AnalysisResult.
 *
 * This is descriptive analytics only (Phase I). It never infers why
 * actual and predicted differ, never scores or grades the trial, and
 * never folds observed deviations (errors, corrections, off-task
 * clicks) into the KLM baseline — those stay separate, reported
 * counts, exactly as docs/klm-methodology.md §9/§10 requires.
 */
export const analyzeTrial: ComputeAnalysisResult = (
  trial: Trial,
  klmResult: KLMResult | null
): AnalysisResult => {
  if (!klmResult) {
    return { valid: false, trialId: trial.id, reason: "missing_klm_result" };
  }

  if (trial.status === "cancelled") {
    return { valid: false, trialId: trial.id, reason: "trial_cancelled" };
  }

  if (trial.status !== "completed") {
    // "ready" or "running" — task_complete hasn't happened yet.
    return { valid: false, trialId: trial.id, reason: "trial_incomplete" };
  }

  if (trial.startedAt === null || trial.completedAt === null) {
    // Defensive: the controller guarantees these are set whenever
    // status is "completed", but this function doesn't assume its
    // caller only ever passes controller-produced trials.
    return { valid: false, trialId: trial.id, reason: "malformed_trial_timestamps" };
  }

  const actualCompletionTimeMs = trial.completedAt - trial.startedAt;
  if (actualCompletionTimeMs < 0) {
    return { valid: false, trialId: trial.id, reason: "malformed_trial_timestamps" };
  }

  const predictedExecutionTimeMs = klmResult.predictedExecutionTimeMs;
  const signedPredictionErrorMs = actualCompletionTimeMs - predictedExecutionTimeMs;
  const absolutePredictionErrorMs = Math.abs(signedPredictionErrorMs);

  // Division-by-zero guard: null, never Infinity/NaN, never a
  // fabricated number.
  const percentagePredictionError =
    predictedExecutionTimeMs !== 0
      ? (signedPredictionErrorMs / predictedExecutionTimeMs) * 100
      : null;
  const actualToPredictedRatio =
    predictedExecutionTimeMs !== 0 ? actualCompletionTimeMs / predictedExecutionTimeMs : null;

  const observed = countObservedEvents(trial.events);

  return {
    valid: true,
    trialId: trial.id,
    klmParameterSetId: klmResult.parameterSetId,
    actualCompletionTimeMs,
    predictedExecutionTimeMs,
    measuredResponseTimeMs: klmResult.measuredResponseTimeMs,
    signedPredictionErrorMs,
    absolutePredictionErrorMs,
    percentagePredictionError,
    actualToPredictedRatio,
    ...observed,
  };
};

interface ObservedEventCounts {
  clicks: number;
  keystrokes: number;
  corrections: number;
  validationErrors: number;
  offTaskInteractions: number;
  submitAttempts: number;
}

/**
 * Counts observed deviation/interaction evidence from a trial's event
 * log. Distinct from lib/klm/deriveInputs.ts's keystroke counting:
 * that function counts only PRINTABLE keystrokes per field, to build
 * the KLM baseline's K operator count. This function counts ALL
 * key_down events (including corrections) as an observed total —
 * different purpose, different number, by design.
 */
function countObservedEvents(events: ExperimentEvent[]): ObservedEventCounts {
  let clicks = 0;
  let keystrokes = 0;
  let corrections = 0;
  let validationErrors = 0;
  let offTaskInteractions = 0;
  let submitAttempts = 0;

  for (const event of events) {
    switch (event.type) {
      case "click":
        clicks += 1;
        if (event.target === "button:submit") submitAttempts += 1;
        if (OFF_TASK_CLICK_TARGETS.has(event.target)) offTaskInteractions += 1;
        break;
      case "key_down":
        keystrokes += 1;
        if (event.metadata?.character_class === "backspace") corrections += 1;
        break;
      case "validation_error":
        validationErrors += 1;
        break;
      default:
        break;
    }
  }

  return { clicks, keystrokes, corrections, validationErrors, offTaskInteractions, submitAttempts };
}
