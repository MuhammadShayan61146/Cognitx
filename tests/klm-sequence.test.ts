import { describe, expect, it } from "vitest";
import { LOGIN_TASK_KLM_DECOMPOSITION } from "@/experiments/login-task/klm-decomposition";
import { buildKLMSequence } from "@/lib/klm";

function countByCode(operators: { code: string; count: number }[]) {
  const counts: Record<string, number> = {};
  for (const op of operators) counts[op.code] = (counts[op.code] ?? 0) + op.count;
  return counts;
}

describe("LOGIN_TASK_KLM_DECOMPOSITION", () => {
  it("has the exact per-code step counts documented in docs/klm-methodology.md §4", () => {
    const counts = countByCode(
      LOGIN_TASK_KLM_DECOMPOSITION.steps.map((s) => ({
        code: s.code,
        count: s.countSource === "fixed" ? (s.fixedCount ?? 1) : 1,
      }))
    );
    // K steps are counted as "1 step" here (2 steps: username, password) —
    // their runtime COUNT depends on data, tested separately below.
    expect(counts.M).toBe(3);
    expect(counts.P).toBe(4);
    expect(counts.B).toBe(4);
    expect(counts.H).toBe(4);
    expect(counts.K).toBe(2); // two K steps: type username, type password
  });

  it("contains no R step — R is measured, never modeled", () => {
    expect(LOGIN_TASK_KLM_DECOMPOSITION.steps.some((s) => s.code === "R")).toBe(false);
  });
});

describe("buildKLMSequence", () => {
  it("resolves K steps to the given keystroke counts and leaves fixed steps unchanged", () => {
    const sequence = buildKLMSequence(
      LOGIN_TASK_KLM_DECOMPOSITION,
      { usernameKeystrokes: 12, passwordKeystrokes: 10 },
      "trial_abc"
    );

    const counts = countByCode(sequence.operators);
    expect(counts.M).toBe(3);
    expect(counts.P).toBe(4);
    expect(counts.B).toBe(4);
    expect(counts.H).toBe(4);
    expect(counts.K).toBe(22); // 12 + 10, substituted from observed data
  });

  it("carries sourceTrialId and taskModelVersion through", () => {
    const sequence = buildKLMSequence(
      LOGIN_TASK_KLM_DECOMPOSITION,
      { usernameKeystrokes: 0, passwordKeystrokes: 0 },
      "trial_xyz"
    );
    expect(sequence.sourceTrialId).toBe("trial_xyz");
    expect(sequence.taskModelVersion).toBe(LOGIN_TASK_KLM_DECOMPOSITION.version);
  });

  it("produces operators with no time value (not resolved until calculateKLM)", () => {
    const sequence = buildKLMSequence(
      LOGIN_TASK_KLM_DECOMPOSITION,
      { usernameKeystrokes: 5, passwordKeystrokes: 5 },
      "trial_1"
    );
    for (const op of sequence.operators) {
      expect(op).not.toHaveProperty("unitTimeMs");
    }
  });
});
