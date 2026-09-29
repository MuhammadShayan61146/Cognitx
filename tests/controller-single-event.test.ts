import { describe, expect, it } from "vitest";
import {
  createReadyTrial,
  beginTask,
  completeTask,
  cancelTask,
  recordInteractionEvent,
} from "@/lib/experiment";

/**
 * The corrective patch moves persistence outside of anything React
 * might invoke more than once, specifically so that a controller
 * operation is never accidentally executed twice. That guarantee only
 * matters if each operation is a single, well-defined unit of work in
 * the first place — these tests pin that down at the controller level,
 * independent of React.
 */
describe("controller operations append exactly one event per call", () => {
  it("beginTask appends exactly one event", () => {
    const ready = createReadyTrial("login-task");
    const running = beginTask(ready);
    expect(running.events.length - ready.events.length).toBe(1);
  });

  it("completeTask appends exactly one event", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const completed = completeTask(running);
    expect(completed.events.length - running.events.length).toBe(1);
  });

  it("cancelTask appends exactly one event", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const cancelled = cancelTask(running);
    expect(cancelled.events.length - running.events.length).toBe(1);
  });

  it("recordInteractionEvent appends exactly one event", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const next = recordInteractionEvent(running, "click", "menu:login");
    expect(next.events.length - running.events.length).toBe(1);
  });

  it("calling the same operation twice independently produces two separately-valid results, not a doubled event list on one trial", () => {
    // Mirrors what a React Strict Mode double-invocation would do if
    // it happened: call the SAME pure function twice with the SAME
    // input. Each call must independently return one-event-more than
    // its input — proving the function itself never appends two
    // events for one call, regardless of how many times it's invoked.
    const running = beginTask(createReadyTrial("login-task"));
    const resultA = recordInteractionEvent(running, "click", "menu:login");
    const resultB = recordInteractionEvent(running, "click", "menu:login");

    expect(resultA.events.length - running.events.length).toBe(1);
    expect(resultB.events.length - running.events.length).toBe(1);
    // Different calls, different event ids — confirms resultA/resultB
    // are independent objects, not shared/mutated state.
    expect(resultA.events[resultA.events.length - 1]?.id).not.toBe(
      resultB.events[resultB.events.length - 1]?.id
    );
  });
});
