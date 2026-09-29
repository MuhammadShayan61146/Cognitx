import { describe, expect, it } from "vitest";
import { computeMultiTrialSummary } from "@/lib/analytics";
import type { ValidAnalysisResult } from "@/types/domain";

function valid(overrides: Partial<ValidAnalysisResult> = {}): ValidAnalysisResult {
  return {
    valid: true,
    trialId: "trial",
    klmParameterSetId: "klm-standard-v1",
    actualCompletionTimeMs: 10000,
    predictedExecutionTimeMs: 10000,
    measuredResponseTimeMs: null,
    signedPredictionErrorMs: 0,
    absolutePredictionErrorMs: 0,
    percentagePredictionError: 0,
    actualToPredictedRatio: 1,
    clicks: 0,
    keystrokes: 0,
    corrections: 0,
    validationErrors: 0,
    offTaskInteractions: 0,
    submitAttempts: 0,
    ...overrides,
  };
}

describe("computeMultiTrialSummary", () => {
  it("computes mean/median/min/max completion time correctly (known values)", () => {
    const analyses = [
      valid({ trialId: "a", actualCompletionTimeMs: 10000 }),
      valid({ trialId: "b", actualCompletionTimeMs: 20000 }),
      valid({ trialId: "c", actualCompletionTimeMs: 30000 }),
    ];
    const summary = computeMultiTrialSummary(analyses);
    expect(summary.trialCount).toBe(3);
    expect(summary.meanCompletionMs).toBe(20000);
    expect(summary.medianCompletionMs).toBe(20000);
    expect(summary.minCompletionMs).toBe(10000);
    expect(summary.maxCompletionMs).toBe(30000);
  });

  it("computes median correctly for an even number of trials (average of two middle values)", () => {
    const analyses = [10000, 20000, 30000, 40000].map((ms, i) =>
      valid({ trialId: `t${i}`, actualCompletionTimeMs: ms })
    );
    expect(computeMultiTrialSummary(analyses).medianCompletionMs).toBe(25000);
  });

  it("computes sample standard deviation (n-1) against a hand-checked value", () => {
    // Values 10000, 20000, 30000: mean=20000, sq diffs=1e8,0,1e8, sum=2e8,
    // variance = 2e8/(3-1) = 1e8, stdDev = 10000.
    const analyses = [10000, 20000, 30000].map((ms, i) => valid({ trialId: `t${i}`, actualCompletionTimeMs: ms }));
    expect(computeMultiTrialSummary(analyses).stdDevCompletionMs).toBe(10000);
  });

  it("returns null standard deviation for a single trial (never 0)", () => {
    const summary = computeMultiTrialSummary([valid()]);
    expect(summary.stdDevCompletionMs).toBeNull();
  });

  it("computes mean signed and mean absolute prediction error", () => {
    const analyses = [
      valid({ trialId: "a", signedPredictionErrorMs: 1000, absolutePredictionErrorMs: 1000 }),
      valid({ trialId: "b", signedPredictionErrorMs: -3000, absolutePredictionErrorMs: 3000 }),
    ];
    const summary = computeMultiTrialSummary(analyses);
    expect(summary.meanSignedPredictionErrorMs).toBe(-1000); // (1000 + -3000) / 2
    expect(summary.meanAbsolutePredictionErrorMs).toBe(2000); // (1000 + 3000) / 2
  });

  it("throws rather than silently producing a fake summary for an empty array", () => {
    expect(() => computeMultiTrialSummary([])).toThrow();
  });
});
