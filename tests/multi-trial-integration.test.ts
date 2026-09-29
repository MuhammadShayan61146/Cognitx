import { describe, expect, it } from "vitest";
import { prepareMultiTrialResults } from "@/lib/results";
import type { ExperimentEvent, Trial } from "@/types/domain";

let idCounter = 0;
function event(partial: Partial<ExperimentEvent> & Pick<ExperimentEvent, "type" | "target" | "relativeTime">): ExperimentEvent {
  idCounter += 1;
  return { id: `evt_${idCounter}`, timestamp: partial.relativeTime, ...partial };
}

function completedTrial(id: string, completedAt: number): Trial {
  return {
    id,
    experimentId: "login-task",
    startedAt: 0,
    completedAt,
    status: "completed",
    events: [
      event({ type: "task_start", target: "system", relativeTime: 0 }),
      event({ type: "click", target: "button:submit", relativeTime: completedAt - 20 }),
      event({ type: "task_complete", target: "system", relativeTime: completedAt }),
    ],
    metrics: null,
  };
}

function cancelledTrial(id: string): Trial {
  return {
    id,
    experimentId: "login-task",
    startedAt: 0,
    completedAt: 3000,
    status: "cancelled",
    events: [event({ type: "task_start", target: "system", relativeTime: 0 })],
    metrics: null,
  };
}

function incompleteTrial(id: string): Trial {
  return {
    id,
    experimentId: "login-task",
    startedAt: 0,
    completedAt: null,
    status: "running",
    events: [event({ type: "task_start", target: "system", relativeTime: 0 })],
    metrics: null,
  };
}

describe("prepareMultiTrialResults — only valid completed trials contribute to the aggregate", () => {
  it("excludes cancelled and incomplete trials from summary/validAnalyses, but still lists them in bundles", () => {
    const trials = [completedTrial("done1", 10000), cancelledTrial("cancelled1"), incompleteTrial("running1")];
    const result = prepareMultiTrialResults(trials);

    expect(result.bundles).toHaveLength(3); // every trial is still a record
    expect(result.validAnalyses).toHaveLength(1);
    expect(result.validAnalyses[0]?.trialId).toBe("done1");
    expect(result.completedCount).toBe(1);
    expect(result.cancelledCount).toBe(1);
    expect(result.incompleteCount).toBe(1);
    expect(result.summary).not.toBeNull();
    expect(result.summary?.trialCount).toBe(1);
  });

  it("returns a null summary (not a zero-filled one) when there are no valid completed trials", () => {
    const trials = [cancelledTrial("c1"), incompleteTrial("r1")];
    const result = prepareMultiTrialResults(trials);
    expect(result.validAnalyses).toHaveLength(0);
    expect(result.summary).toBeNull();
  });

  it("aggregates exactly the completed trials' actual completion times, unaffected by cancelled/incomplete ones", () => {
    const trials = [
      completedTrial("a", 10000),
      completedTrial("b", 20000),
      cancelledTrial("noise1"),
      incompleteTrial("noise2"),
    ];
    const result = prepareMultiTrialResults(trials);
    expect(result.summary?.trialCount).toBe(2);
    expect(result.summary?.meanCompletionMs).toBe(15000);
  });

  it("returns trials sorted most-recent-first, matching sortTrialsByRecency", () => {
    const trials = [completedTrial("older", 5000), completedTrial("newer", 5000)];
    trials[0]!.startedAt = 100;
    trials[1]!.startedAt = 200;
    const result = prepareMultiTrialResults(trials);
    expect(result.bundles.map((b) => b.trial.id)).toEqual(["newer", "older"]);
  });
});
