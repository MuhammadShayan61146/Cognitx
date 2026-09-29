import { describe, expect, it } from "vitest";
import {
  createReadyTrial,
  beginTask,
  completeTask,
  recordInteractionEvent,
} from "@/lib/experiment";
import type { Trial } from "@/types/domain";

/**
 * Drives the REAL controller functions (not hand-built event arrays)
 * through the same call sequences the UI makes, then asserts
 * lifecycle integrity: exactly one task_start (first), at most one
 * task_complete (last), non-decreasing timestamps, and nothing
 * recordable after completion.
 */
function types(trial: Trial): string[] {
  return trial.events.map((e) => e.type);
}

function assertLifecycleIntegrity(trial: Trial) {
  const t = types(trial);
  expect(t[0]).toBe("task_start");
  expect(t.filter((x) => x === "task_start")).toHaveLength(1);
  expect(t.filter((x) => x === "task_complete")).toHaveLength(1);
  expect(t[t.length - 1]).toBe("task_complete");

  for (let i = 1; i < trial.events.length; i += 1) {
    const prev = trial.events[i - 1];
    const curr = trial.events[i];
    expect(curr!.relativeTime).toBeGreaterThanOrEqual(prev!.relativeTime);
  }
}

describe("clean trial: task_start -> interaction -> submit -> task_complete", () => {
  it("produces exactly one start and one completion, in order", () => {
    let trial = beginTask(createReadyTrial("login-task"));
    trial = recordInteractionEvent(trial, "click", "menu:login");
    trial = recordInteractionEvent(trial, "click", "field:username");
    trial = recordInteractionEvent(trial, "focus", "field:username");
    trial = recordInteractionEvent(trial, "key_down", "field:username", { character_class: "printable" });
    trial = recordInteractionEvent(trial, "blur", "field:username");
    trial = recordInteractionEvent(trial, "click", "field:password");
    trial = recordInteractionEvent(trial, "focus", "field:password");
    trial = recordInteractionEvent(trial, "key_down", "field:password", { character_class: "printable" });
    trial = recordInteractionEvent(trial, "blur", "field:password");
    trial = recordInteractionEvent(trial, "click", "button:submit");
    trial = completeTask(trial);

    assertLifecycleIntegrity(trial);
    expect(types(trial)).not.toContain("validation_error");
    expect(trial.status).toBe("completed");
  });
});

describe("error trial: invalid submit -> continued interaction -> successful submit -> task_complete", () => {
  it("records the validation_error, allows continued interaction, and still completes exactly once", () => {
    let trial = beginTask(createReadyTrial("login-task"));
    trial = recordInteractionEvent(trial, "click", "menu:login");
    // First submit attempt with an empty field: click, then validation_error, no completion.
    trial = recordInteractionEvent(trial, "click", "button:submit");
    trial = recordInteractionEvent(trial, "validation_error", "form:login");
    expect(trial.status).toBe("running"); // an error is NOT terminal

    // Continued interaction after the error.
    trial = recordInteractionEvent(trial, "click", "field:username");
    trial = recordInteractionEvent(trial, "key_down", "field:username", { character_class: "printable" });
    trial = recordInteractionEvent(trial, "click", "field:password");
    trial = recordInteractionEvent(trial, "key_down", "field:password", { character_class: "printable" });

    // Second submit attempt succeeds.
    trial = recordInteractionEvent(trial, "click", "button:submit");
    trial = completeTask(trial);

    assertLifecycleIntegrity(trial);
    expect(types(trial).filter((x) => x === "validation_error")).toHaveLength(1);
    expect(trial.events.filter((e) => e.type === "click" && e.target === "button:submit")).toHaveLength(2);
  });
});

describe("no impossible lifecycle transitions", () => {
  it("cannot record an interaction event after completion", () => {
    const completed = completeTask(beginTask(createReadyTrial("login-task")));
    expect(() => recordInteractionEvent(completed, "click", "menu:login")).toThrow();
  });

  it("cannot produce a duplicate task_complete", () => {
    const completed = completeTask(beginTask(createReadyTrial("login-task")));
    expect(() => completeTask(completed)).toThrow();
  });
});
