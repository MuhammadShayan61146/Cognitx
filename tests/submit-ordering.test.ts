import { describe, expect, it } from "vitest";
import { createReadyTrial, beginTask, completeTask, recordInteractionEvent } from "@/lib/experiment";

/**
 * Mirrors LoginSimulatedApp's handleSubmit sequence exactly (see
 * components/experiment/LoginSimulatedApp.tsx):
 *   1. always: click on "button:submit"
 *   2. if invalid: validation_error, no completion
 *   3. if valid: task_complete
 *
 * Exercised here at the controller level — the same sequence of
 * controller calls the UI makes, in the same order — since the UI
 * layer itself isn't covered by automated tests in this project (see
 * the note in persistence-boundary.test.ts).
 */
describe("Submit event ordering", () => {
  it("valid submission: click:button:submit -> task_complete, in that order", () => {
    let trial = beginTask(createReadyTrial("login-task"));

    trial = recordInteractionEvent(trial, "click", "button:submit");
    trial = completeTask(trial); // simulates: fields were non-empty

    const types = trial.events.map((e) => e.type);
    const submitIndex = types.indexOf("click");
    const completeIndex = types.indexOf("task_complete");

    expect(submitIndex).toBeGreaterThanOrEqual(0);
    expect(completeIndex).toBeGreaterThan(submitIndex);
    expect(types).not.toContain("validation_error");
    expect(trial.status).toBe("completed");
  });

  it("invalid submission: click:button:submit -> validation_error, with no task_complete", () => {
    let trial = beginTask(createReadyTrial("login-task"));

    trial = recordInteractionEvent(trial, "click", "button:submit");
    trial = recordInteractionEvent(trial, "validation_error", "form:login"); // simulates: a field was empty

    const types = trial.events.map((e) => e.type);
    const submitIndex = types.indexOf("click");
    const validationIndex = types.indexOf("validation_error");

    expect(submitIndex).toBeGreaterThanOrEqual(0);
    expect(validationIndex).toBeGreaterThan(submitIndex);
    expect(types).not.toContain("task_complete");
    expect(trial.status).toBe("running"); // never transitioned — task is still in progress
  });
});
