import { describe, expect, it } from "vitest";
import { analyzeTrial } from "@/lib/analytics";
import type { ExperimentEvent, Trial } from "@/types/domain";
import type { KLMResult } from "@/lib/klm";

let idCounter = 0;
function event(partial: Partial<ExperimentEvent> & Pick<ExperimentEvent, "type" | "target" | "relativeTime">): ExperimentEvent {
  idCounter += 1;
  return { id: `evt_${idCounter}`, timestamp: partial.relativeTime, ...partial };
}

function completedTrial(opts: {
  startedAt?: number;
  completedAt?: number;
  events?: ExperimentEvent[];
  status?: Trial["status"];
}): Trial {
  return {
    id: "trial_test",
    experimentId: "login-task",
    startedAt: opts.startedAt ?? 0,
    completedAt: opts.completedAt ?? 16560,
    status: opts.status ?? "completed",
    events: opts.events ?? [],
    metrics: null,
  };
}

function klmResult(overrides: Partial<KLMResult> = {}): KLMResult {
  return {
    sequence: { operators: [], sourceTrialId: "trial_test", taskModelVersion: "1.0.0" },
    parameterSetId: "klm-standard-v1",
    predictedExecutionTimeMs: 16560,
    measuredResponseTimeMs: null,
    breakdown: [],
    assumptions: [],
    ...overrides,
  };
}

describe("analyzeTrial — actual completion time", () => {
  it("uses completedAt - startedAt, not any proxy", () => {
    const trial = completedTrial({ startedAt: 1000, completedAt: 19560 });
    const result = analyzeTrial(trial, klmResult());
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.actualCompletionTimeMs).toBe(18560);
  });
});

describe("analyzeTrial — prediction error metrics", () => {
  it("computes signed error (positive: actual slower)", () => {
    const trial = completedTrial({ completedAt: 18000 });
    const result = analyzeTrial(trial, klmResult({ predictedExecutionTimeMs: 16560 }));
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.signedPredictionErrorMs).toBe(1440);
  });

  it("computes signed error (negative: actual faster)", () => {
    const trial = completedTrial({ completedAt: 14000 });
    const result = analyzeTrial(trial, klmResult({ predictedExecutionTimeMs: 16560 }));
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.signedPredictionErrorMs).toBe(-2560);
  });

  it("computes absolute error as the magnitude of signed error", () => {
    const trial = completedTrial({ completedAt: 14000 });
    const result = analyzeTrial(trial, klmResult({ predictedExecutionTimeMs: 16560 }));
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.absolutePredictionErrorMs).toBe(2560);
  });

  it("computes percentage error as (signed / predicted) * 100", () => {
    const trial = completedTrial({ completedAt: 18000 });
    const result = analyzeTrial(trial, klmResult({ predictedExecutionTimeMs: 16560 }));
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.percentagePredictionError).toBeCloseTo(8.6957, 3);
  });

  it("computes actual/predicted ratio", () => {
    const trial = completedTrial({ completedAt: 16560 });
    const result = analyzeTrial(trial, klmResult({ predictedExecutionTimeMs: 16560 }));
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.actualToPredictedRatio).toBe(1);
  });

  it("guards against division by zero: null, not Infinity/NaN", () => {
    const trial = completedTrial({ completedAt: 5000 });
    const result = analyzeTrial(trial, klmResult({ predictedExecutionTimeMs: 0 }));
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.percentagePredictionError).toBeNull();
      expect(result.actualToPredictedRatio).toBeNull();
    }
  });
});

describe("analyzeTrial — R separation", () => {
  it("passes measuredResponseTimeMs through without altering the prediction or actual time", () => {
    const trial = completedTrial({ completedAt: 16560 });
    const withoutR = analyzeTrial(trial, klmResult({ measuredResponseTimeMs: null }));
    const withR = analyzeTrial(trial, klmResult({ measuredResponseTimeMs: 5000 }));

    expect(withoutR.valid && withR.valid).toBe(true);
    if (withoutR.valid && withR.valid) {
      expect(withR.measuredResponseTimeMs).toBe(5000);
      expect(withR.predictedExecutionTimeMs).toBe(withoutR.predictedExecutionTimeMs);
      expect(withR.actualCompletionTimeMs).toBe(withoutR.actualCompletionTimeMs);
      expect(withR.signedPredictionErrorMs).toBe(withoutR.signedPredictionErrorMs);
    }
  });
});

describe("analyzeTrial — edge cases", () => {
  it("returns invalid/missing_klm_result rather than fabricating a prediction", () => {
    const trial = completedTrial({});
    const result = analyzeTrial(trial, null);
    expect(result).toEqual({ valid: false, trialId: "trial_test", reason: "missing_klm_result" });
  });

  it("returns invalid/trial_cancelled without fabricating an actual completion time", () => {
    const trial = completedTrial({ status: "cancelled" });
    const result = analyzeTrial(trial, klmResult());
    expect(result).toEqual({ valid: false, trialId: "trial_test", reason: "trial_cancelled" });
  });

  it("returns invalid/trial_incomplete for a running trial", () => {
    const trial = completedTrial({ status: "running" });
    const result = analyzeTrial(trial, klmResult());
    expect(result).toEqual({ valid: false, trialId: "trial_test", reason: "trial_incomplete" });
  });

  it("returns invalid/trial_incomplete for a trial still in READY", () => {
    const trial: Trial = {
      id: "trial_ready",
      experimentId: "login-task",
      startedAt: null,
      completedAt: null,
      status: "ready",
      events: [],
      metrics: null,
    };
    const result = analyzeTrial(trial, klmResult());
    expect(result).toEqual({ valid: false, trialId: "trial_ready", reason: "trial_incomplete" });
  });

  it("returns invalid/malformed_trial_timestamps for a completed trial with no startedAt (defensive)", () => {
    const trial = completedTrial({});
    trial.startedAt = null;
    const result = analyzeTrial(trial, klmResult());
    expect(result).toEqual({ valid: false, trialId: "trial_test", reason: "malformed_trial_timestamps" });
  });
});

describe("analyzeTrial — deviation/error separation", () => {
  it("counts observed deviations descriptively without changing the prediction", () => {
    const events = [
      event({ type: "click", target: "button:submit", relativeTime: 1 }),
      event({ type: "validation_error", target: "form:login", relativeTime: 2 }),
      event({
        type: "key_down",
        target: "field:username",
        relativeTime: 3,
        metadata: { character_class: "backspace" },
      }),
      event({ type: "click", target: "menu:settings", relativeTime: 4 }),
      event({ type: "click", target: "button:submit", relativeTime: 5 }),
    ];
    const trial = completedTrial({ events });
    const withoutErrors = analyzeTrial(completedTrial({}), klmResult());
    const withErrors = analyzeTrial(trial, klmResult());

    expect(withoutErrors.valid && withErrors.valid).toBe(true);
    if (withoutErrors.valid && withErrors.valid) {
      // The deviations are visible in the counts...
      expect(withErrors.validationErrors).toBe(1);
      expect(withErrors.corrections).toBe(1);
      expect(withErrors.offTaskInteractions).toBe(1);
      expect(withErrors.submitAttempts).toBe(2);
      // ...but never change the KLM prediction itself.
      expect(withErrors.predictedExecutionTimeMs).toBe(withoutErrors.predictedExecutionTimeMs);
    }
  });
});

describe("analyzeTrial — purity", () => {
  it("does not mutate the input trial", () => {
    const trial = completedTrial({
      events: [event({ type: "click", target: "button:submit", relativeTime: 1 })],
    });
    const snapshot = JSON.parse(JSON.stringify(trial));
    analyzeTrial(trial, klmResult());
    expect(trial).toEqual(snapshot);
  });

  it("does not mutate the input KLMResult", () => {
    const result = klmResult();
    const snapshot = JSON.parse(JSON.stringify(result));
    analyzeTrial(completedTrial({}), result);
    expect(result).toEqual(snapshot);
  });

  it("is deterministic — same inputs produce an identical result", () => {
    const trial = completedTrial({});
    const result = klmResult();
    expect(analyzeTrial(trial, result)).toEqual(analyzeTrial(trial, result));
  });
});
