import { describe, expect, it } from "vitest";
import {
  createReadyTrial,
  beginTask,
  completeTask,
  cancelTask,
  resetTrial,
  InvalidTransitionError,
} from "@/lib/experiment";

describe("createReadyTrial", () => {
  it("creates a trial with no fabricated data", () => {
    const trial = createReadyTrial("login-task");
    expect(trial.status).toBe("ready");
    expect(trial.experimentId).toBe("login-task");
    expect(trial.startedAt).toBeNull();
    expect(trial.completedAt).toBeNull();
    expect(trial.events).toEqual([]);
    expect(trial.metrics).toBeNull();
    expect(trial.id).toMatch(/^trial_/);
  });
});

describe("beginTask", () => {
  it("establishes the timing zero-point and logs task_start", () => {
    const ready = createReadyTrial("login-task");
    const running = beginTask(ready);

    expect(running.status).toBe("running");
    expect(typeof running.startedAt).toBe("number");
    expect(running.events).toHaveLength(1);
    expect(running.events[0]?.type).toBe("task_start");
    expect(running.events[0]?.relativeTime).toBe(0);
  });

  it("throws when called on a trial that is not READY", () => {
    const ready = createReadyTrial("login-task");
    const running = beginTask(ready);
    expect(() => beginTask(running)).toThrow(InvalidTransitionError);
  });
});

describe("completeTask", () => {
  it("finalizes the trial without fabricating PerformanceMetrics", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const completed = completeTask(running);

    expect(completed.status).toBe("completed");
    expect(typeof completed.completedAt).toBe("number");
    expect(completed.completedAt).toBeGreaterThanOrEqual(running.startedAt as number);
    expect(completed.events.some((e) => e.type === "task_complete")).toBe(true);
    // The core "no invented metrics" guarantee for this phase:
    expect(completed.metrics).toBeNull();
  });

  it("throws when completing a trial that was never started (READY)", () => {
    const ready = createReadyTrial("login-task");
    expect(() => completeTask(ready)).toThrow(InvalidTransitionError);
  });

  it("throws when completing an already-completed trial", () => {
    const completed = completeTask(beginTask(createReadyTrial("login-task")));
    expect(() => completeTask(completed)).toThrow(InvalidTransitionError);
  });
});

describe("cancelTask", () => {
  it("finalizes the trial as cancelled, distinct from completed", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const cancelled = cancelTask(running);

    expect(cancelled.status).toBe("cancelled");
    expect(typeof cancelled.completedAt).toBe("number");
    expect(cancelled.events.some((e) => e.type === "task_cancelled")).toBe(true);
    expect(cancelled.metrics).toBeNull();
  });
});

describe("resetTrial", () => {
  it("returns a fresh trial with a new id, regardless of prior status", () => {
    const original = createReadyTrial("login-task");
    const completed = completeTask(beginTask(original));
    const reset = resetTrial("login-task", completed.status);

    expect(reset.status).toBe("ready");
    expect(reset.id).not.toBe(original.id);
    expect(reset.events).toEqual([]);
  });
});

describe("privacy: lifecycle events never carry field data", () => {
  it("task_start/task_complete/task_cancelled events have no metadata", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const completed = completeTask(running);
    const cancelled = cancelTask(beginTask(createReadyTrial("login-task")));

    for (const event of [...completed.events, ...cancelled.events]) {
      expect(event.metadata).toBeUndefined();
      expect(event.target).toBe("system");
    }
  });
});
