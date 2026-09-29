import { describe, expect, it } from "vitest";
import { createReadyTrial, beginTask, recordInteractionEvent } from "@/lib/experiment";

describe("recordInteractionEvent", () => {
  it("appends a correctly-shaped event while RUNNING", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const next = recordInteractionEvent(running, "click", "menu:login");

    expect(next.events).toHaveLength(2); // task_start + this click
    const clickEvent = next.events[1];
    expect(clickEvent?.type).toBe("click");
    expect(clickEvent?.target).toBe("menu:login");
    expect(typeof clickEvent?.relativeTime).toBe("number");
    expect(clickEvent?.relativeTime).toBeGreaterThanOrEqual(0);
  });

  it("attaches only the passed metadata, never anything else", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const next = recordInteractionEvent(running, "key_down", "field:username", {
      character_class: "printable",
    });

    const event = next.events[1];
    expect(event?.metadata).toEqual({ character_class: "printable" });
  });

  it("throws when the trial is READY (not started)", () => {
    const ready = createReadyTrial("login-task");
    expect(() => recordInteractionEvent(ready, "click", "menu:login")).toThrow();
  });

  it("throws when the trial is COMPLETED", () => {
    const running = beginTask(createReadyTrial("login-task"));
    // Deliberately not importing completeTask here to keep this test
    // focused on recordInteractionEvent's own guard — a trial forced
    // into a non-running status is enough to exercise the check.
    const completed = { ...running, status: "completed" as const };
    expect(() => recordInteractionEvent(completed, "click", "menu:login")).toThrow();
  });

  it("does not mutate the trial passed in (returns a new object)", () => {
    const running = beginTask(createReadyTrial("login-task"));
    const originalEventCount = running.events.length;
    recordInteractionEvent(running, "click", "menu:login");
    expect(running.events).toHaveLength(originalEventCount);
  });
});
