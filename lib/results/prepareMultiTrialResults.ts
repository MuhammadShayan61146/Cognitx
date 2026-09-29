import type { Trial, ValidAnalysisResult } from "@/types/domain";
import type { MultiTrialSummary } from "@/lib/analytics";
import { computeMultiTrialSummary } from "@/lib/analytics";
import { prepareTrialResults, type TrialResultsBundle } from "./prepareTrialResults";
import { sortTrialsByRecency } from "./trialHistory";

export interface MultiTrialResultsBundle {
  /** Every stored trial, most recent first, each fully composed
   * through the pipeline (trial + klmResult + analysis) — used for
   * trial history display and for the export formats, which include
   * cancelled/incomplete trials as records even though they don't
   * contribute to `summary`. */
  bundles: TrialResultsBundle[];
  /** Convenience subset: only trials that produced a
   * ValidAnalysisResult (status "completed", well-formed timestamps). */
  validAnalyses: ValidAnalysisResult[];
  completedCount: number;
  cancelledCount: number;
  incompleteCount: number;
  /** `null` when `validAnalyses` is empty — never a zero-filled
   * summary. See docs/architecture.md's multi-trial analytics section. */
  summary: MultiTrialSummary | null;
}

/**
 * Composes every stored trial through the same pipeline
 * `prepareTrialResults` uses, then aggregates the valid subset. This
 * is the ONLY place that decides which trials contribute to
 * `summary` — cancelled, incomplete, and malformed-completed trials
 * are excluded by construction (they simply don't produce a
 * `ValidAnalysisResult`), not by an ad hoc filter a caller could get
 * wrong.
 */
export function prepareMultiTrialResults(trials: Trial[]): MultiTrialResultsBundle {
  const sorted = sortTrialsByRecency(trials);
  const bundles = sorted.map((trial) => prepareTrialResults(trial));
  const validAnalyses = bundles
    .map((b) => b.analysis)
    .filter((a): a is ValidAnalysisResult => a.valid);

  return {
    bundles,
    validAnalyses,
    completedCount: trials.filter((t) => t.status === "completed").length,
    cancelledCount: trials.filter((t) => t.status === "cancelled").length,
    incompleteCount: trials.filter((t) => t.status === "ready" || t.status === "running").length,
    summary: validAnalyses.length > 0 ? computeMultiTrialSummary(validAnalyses) : null,
  };
}
