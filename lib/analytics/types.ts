/**
 * Analytics module boundary.
 *
 * Single-trial actual-vs-predicted analysis (`analyzeTrial`, ./engine)
 * and multi-trial aggregation (`computeMultiTrialSummary`,
 * ./multiTrial) are both implemented.
 */
import type { Trial, AnalysisResult, ValidAnalysisResult } from "@/types/domain";
import type { KLMResult } from "@/lib/klm";

export interface MultiTrialSummary {
  /** Count of VALID, completed trials contributing to every field
   * below — never all stored trials. See
   * lib/results/prepareMultiTrialResults.ts for how cancelled/
   * incomplete/malformed trials are excluded before this is computed. */
  trialCount: number;
  meanCompletionMs: number;
  medianCompletionMs: number;
  minCompletionMs: number;
  maxCompletionMs: number;
  /** Sample standard deviation (n-1). Explicitly nullable — `null`
   * below n=2, must render as "insufficient trials", never silently
   * shown as 0. See Phase B §15 and the Phase B risk register. */
  stdDevCompletionMs: number | null;
  /** Mean of each trial's (actual - predicted). Positive: trials ran
   * longer than modeled on average. Not labeled good/bad. */
  meanSignedPredictionErrorMs: number;
  /** Mean of each trial's |actual - predicted|. */
  meanAbsolutePredictionErrorMs: number;
}

/** Takes already-valid analyses, not raw trials — see
 * lib/analytics/multiTrial.ts for why filtering is the caller's job. */
export type ComputeMultiTrialSummary = (analyses: ValidAnalysisResult[]) => MultiTrialSummary;

/**
 * `klmResult` is nullable so a caller who hasn't computed one yet
 * gets an explicit `missing_klm_result` AnalysisResult rather than
 * being forced to fabricate one.
 */
export type ComputeAnalysisResult = (trial: Trial, klmResult: KLMResult | null) => AnalysisResult;
