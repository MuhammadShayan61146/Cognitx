import type { ValidAnalysisResult } from "@/types/domain";
import type { MultiTrialSummary } from "./types";

/**
 * Aggregates a set of ALREADY-VALID single-trial analyses. This
 * function has no knowledge of Trial status, cancellation, or
 * invalidity — filtering out cancelled/incomplete/malformed trials is
 * the caller's job (lib/results/prepareMultiTrialResults.ts), so that
 * an invalid trial can never silently contaminate a mean or a
 * standard deviation. Pure, deterministic, no React/DOM/IO.
 *
 * Precondition: `analyses.length > 0` (checked by the caller, which
 * returns an explicit "no valid trials" state rather than calling
 * this with an empty array — see lib/results/prepareMultiTrialResults.ts).
 */
export function computeMultiTrialSummary(analyses: ValidAnalysisResult[]): MultiTrialSummary {
  if (analyses.length === 0) {
    throw new Error("computeMultiTrialSummary requires at least one valid analysis.");
  }

  const completionTimes = analyses.map((a) => a.actualCompletionTimeMs);
  const signedErrors = analyses.map((a) => a.signedPredictionErrorMs);
  const absoluteErrors = analyses.map((a) => a.absolutePredictionErrorMs);

  return {
    trialCount: analyses.length,
    meanCompletionMs: mean(completionTimes),
    medianCompletionMs: median(completionTimes),
    minCompletionMs: Math.min(...completionTimes),
    maxCompletionMs: Math.max(...completionTimes),
    stdDevCompletionMs: sampleStdDev(completionTimes),
    meanSignedPredictionErrorMs: mean(signedErrors),
    meanAbsolutePredictionErrorMs: mean(absoluteErrors),
  };
}

function mean(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2;
  }
  return sorted[mid]!;
}

/**
 * Sample standard deviation (n-1 denominator) — the conventional
 * choice for a set of observed trials treated as a sample, not a
 * complete population. `null` below n=2, where a standard deviation
 * is not a meaningful statistic — never silently reported as 0. See
 * docs/architecture.md's multi-trial analytics section.
 */
function sampleStdDev(values: number[]): number | null {
  if (values.length < 2) return null;
  const avg = mean(values);
  const squaredDiffs = values.map((v) => (v - avg) ** 2);
  const variance = squaredDiffs.reduce((sum, v) => sum + v, 0) / (values.length - 1);
  return Math.sqrt(variance);
}
