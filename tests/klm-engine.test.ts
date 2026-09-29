import { describe, expect, it } from "vitest";
import { calculateKLM, buildKLMSequence, type KLMSequence } from "@/lib/klm";
import { KLM_STANDARD_V1 } from "@/config/klm-parameters";
import { LOGIN_TASK_KLM_DECOMPOSITION } from "@/experiments/login-task/klm-decomposition";

function sequenceFor(usernameKeystrokes: number, passwordKeystrokes: number): KLMSequence {
  return buildKLMSequence(
    LOGIN_TASK_KLM_DECOMPOSITION,
    { usernameKeystrokes, passwordKeystrokes },
    "trial_test"
  );
}

describe("calculateKLM — calculation", () => {
  it("matches the hypothetical worked example in docs/klm-methodology.md §11 (12 + 10 chars -> 16560ms)", () => {
    const result = calculateKLM({
      sequence: sequenceFor(12, 10),
      parameterSet: KLM_STANDARD_V1,
    });
    expect(result.predictedExecutionTimeMs).toBe(16560);
  });

  it("produces an explainable breakdown with one entry per operator code, in M/P/B/H/K order", () => {
    const result = calculateKLM({
      sequence: sequenceFor(5, 5),
      parameterSet: KLM_STANDARD_V1,
    });
    expect(result.breakdown.map((b) => b.code)).toEqual(["M", "P", "B", "H", "K"]);
    const m = result.breakdown.find((b) => b.code === "M");
    expect(m).toEqual({ code: "M", label: "Mental preparation", count: 3, unitTimeMs: 1200, subtotalMs: 3600 });
  });
});

describe("calculateKLM — formula T_KLM = 10400 + 280 * (n_username + n_password) ms", () => {
  it.each([
    [0, 0, 10400],
    [5, 5, 13200],
    [12, 10, 16560],
    [20, 20, 21600],
  ])("username=%i password=%i -> %i ms", (u, p, expectedMs) => {
    const result = calculateKLM({ sequence: sequenceFor(u, p), parameterSet: KLM_STANDARD_V1 });
    expect(result.predictedExecutionTimeMs).toBe(expectedMs);
  });
});

describe("calculateKLM — R (system response) treatment", () => {
  it("defaults measuredResponseTimeMs to null when not provided", () => {
    const result = calculateKLM({ sequence: sequenceFor(0, 0), parameterSet: KLM_STANDARD_V1 });
    expect(result.measuredResponseTimeMs).toBeNull();
  });

  it("passes a provided measuredResponseTimeMs through unchanged", () => {
    const result = calculateKLM({
      sequence: sequenceFor(0, 0),
      parameterSet: KLM_STANDARD_V1,
      measuredResponseTimeMs: 47,
    });
    expect(result.measuredResponseTimeMs).toBe(47);
  });

  it("never folds R into predictedExecutionTimeMs", () => {
    const withoutR = calculateKLM({ sequence: sequenceFor(3, 3), parameterSet: KLM_STANDARD_V1 });
    const withR = calculateKLM({
      sequence: sequenceFor(3, 3),
      parameterSet: KLM_STANDARD_V1,
      measuredResponseTimeMs: 5000, // a deliberately large R
    });
    expect(withR.predictedExecutionTimeMs).toBe(withoutR.predictedExecutionTimeMs);
  });

  it("throws if a sequence somehow contains an R operator, rather than silently including it", () => {
    const badSequence: KLMSequence = {
      operators: [{ code: "R", label: "bad", count: 1 }],
      sourceTrialId: "trial_bad",
      taskModelVersion: "1.0.0",
    };
    expect(() => calculateKLM({ sequence: badSequence, parameterSet: KLM_STANDARD_V1 })).toThrow();
  });
});

describe("calculateKLM — purity", () => {
  it("does not mutate the input sequence", () => {
    const sequence = sequenceFor(4, 6);
    const snapshot = JSON.parse(JSON.stringify(sequence));
    calculateKLM({ sequence, parameterSet: KLM_STANDARD_V1 });
    expect(sequence).toEqual(snapshot);
  });

  it("does not mutate the input parameter set", () => {
    const paramsSnapshot = JSON.parse(JSON.stringify(KLM_STANDARD_V1));
    calculateKLM({ sequence: sequenceFor(4, 6), parameterSet: KLM_STANDARD_V1 });
    expect(KLM_STANDARD_V1).toEqual(paramsSnapshot);
  });

  it("is deterministic — same input produces an identical result", () => {
    const input = { sequence: sequenceFor(7, 8), parameterSet: KLM_STANDARD_V1 };
    const resultA = calculateKLM(input);
    const resultB = calculateKLM(input);
    expect(resultA).toEqual(resultB);
  });
});
