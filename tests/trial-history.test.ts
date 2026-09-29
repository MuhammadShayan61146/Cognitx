import { describe, expect, it } from "vitest";
import { sortTrialsByRecency, loadAllStoredTrials } from "@/lib/results";
import type { Trial } from "@/types/domain";

function trial(id: string, startedAt: number | null): Trial {
  return {
    id,
    experimentId: "login-task",
    startedAt,
    completedAt: null,
    status: "ready",
    events: [],
    metrics: null,
  };
}

describe("sortTrialsByRecency", () => {
  it("orders most-recently-started trial first", () => {
    const trials = [trial("a", 100), trial("b", 300), trial("c", 200)];
    expect(sortTrialsByRecency(trials).map((t) => t.id)).toEqual(["b", "c", "a"]);
  });

  it("treats a null startedAt (never begun) as oldest, not excluded", () => {
    const trials = [trial("a", 100), trial("never_started", null)];
    expect(sortTrialsByRecency(trials).map((t) => t.id)).toEqual(["a", "never_started"]);
  });

  it("does not mutate the input array", () => {
    const trials = [trial("a", 100), trial("b", 200)];
    const original = [...trials];
    sortTrialsByRecency(trials);
    expect(trials).toEqual(original);
  });
});

describe("loadAllStoredTrials — outside a browser", () => {
  it("returns an empty array rather than throwing when window is unavailable", () => {
    expect(loadAllStoredTrials()).toEqual([]);
  });
});
