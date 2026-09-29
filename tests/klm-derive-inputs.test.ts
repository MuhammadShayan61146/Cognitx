import { describe, expect, it } from "vitest";
import { deriveKLMInputsFromTrial } from "@/lib/klm";
import type { ExperimentEvent, Trial } from "@/types/domain";

let idCounter = 0;
function event(partial: Partial<ExperimentEvent> & Pick<ExperimentEvent, "type" | "target" | "relativeTime">): ExperimentEvent {
  idCounter += 1;
  return { id: `evt_${idCounter}`, timestamp: partial.relativeTime, ...partial };
}

function trialWithEvents(events: ExperimentEvent[]): Trial {
  return {
    id: "trial_test",
    experimentId: "login-task",
    startedAt: 0,
    completedAt: events.at(-1)?.relativeTime ?? null,
    status: "completed",
    events,
    metrics: null,
  };
}

describe("deriveKLMInputsFromTrial — keystroke counting", () => {
  it("counts only printable key_down events, per field", () => {
    const trial = trialWithEvents([
      event({ type: "key_down", target: "field:username", relativeTime: 1, metadata: { character_class: "printable" } }),
      event({ type: "key_down", target: "field:username", relativeTime: 2, metadata: { character_class: "printable" } }),
      event({ type: "key_down", target: "field:password", relativeTime: 3, metadata: { character_class: "printable" } }),
    ]);

    const result = deriveKLMInputsFromTrial(trial);
    expect(result.usernameKeystrokes).toBe(2);
    expect(result.passwordKeystrokes).toBe(1);
  });

  it("excludes backspace and other classifications from the count", () => {
    const trial = trialWithEvents([
      event({ type: "key_down", target: "field:username", relativeTime: 1, metadata: { character_class: "printable" } }),
      event({ type: "key_down", target: "field:username", relativeTime: 2, metadata: { character_class: "backspace" } }),
      event({ type: "key_down", target: "field:username", relativeTime: 3, metadata: { character_class: "other" } }),
    ]);

    const result = deriveKLMInputsFromTrial(trial);
    expect(result.usernameKeystrokes).toBe(1); // only the printable one
  });

  it("ignores non-key_down events entirely", () => {
    const trial = trialWithEvents([
      event({ type: "click", target: "field:username", relativeTime: 1 }),
      event({ type: "focus", target: "field:username", relativeTime: 2 }),
    ]);
    const result = deriveKLMInputsFromTrial(trial);
    expect(result.usernameKeystrokes).toBe(0);
    expect(result.passwordKeystrokes).toBe(0);
  });
});

describe("deriveKLMInputsFromTrial — R (measured response time)", () => {
  it("computes R as task_complete.relativeTime - submit-click.relativeTime", () => {
    const trial = trialWithEvents([
      event({ type: "click", target: "button:submit", relativeTime: 1000 }),
      event({ type: "task_complete", target: "system", relativeTime: 1042 }),
    ]);
    expect(deriveKLMInputsFromTrial(trial).measuredResponseTimeMs).toBe(42);
  });

  it("returns null when there is no submit click", () => {
    const trial = trialWithEvents([event({ type: "task_complete", target: "system", relativeTime: 1000 })]);
    expect(deriveKLMInputsFromTrial(trial).measuredResponseTimeMs).toBeNull();
  });

  it("returns null when the trial never completed", () => {
    const trial = trialWithEvents([event({ type: "click", target: "button:submit", relativeTime: 1000 })]);
    expect(deriveKLMInputsFromTrial(trial).measuredResponseTimeMs).toBeNull();
  });
});

describe("deriveKLMInputsFromTrial — error/deviation separation", () => {
  it("validation_error, correction (backspace), and off-task clicks never inflate keystroke counts", () => {
    const trial = trialWithEvents([
      event({ type: "click", target: "button:submit", relativeTime: 1 }),
      event({ type: "validation_error", target: "form:login", relativeTime: 2 }),
      event({ type: "key_down", target: "field:username", relativeTime: 3, metadata: { character_class: "backspace" } }),
      event({ type: "click", target: "menu:settings", relativeTime: 4 }), // off-task
      event({ type: "key_down", target: "field:username", relativeTime: 5, metadata: { character_class: "printable" } }),
    ]);

    const result = deriveKLMInputsFromTrial(trial);
    // Only the one printable keystroke counts — none of the error/
    // deviation events change this number.
    expect(result.usernameKeystrokes).toBe(1);
    expect(result.passwordKeystrokes).toBe(0);
  });
});

describe("deriveKLMInputsFromTrial — privacy shape", () => {
  it("returns only numbers/null — never a string that could carry field content", () => {
    const trial = trialWithEvents([
      event({ type: "key_down", target: "field:username", relativeTime: 1, metadata: { character_class: "printable" } }),
      event({ type: "click", target: "button:submit", relativeTime: 2 }),
      event({ type: "task_complete", target: "system", relativeTime: 3 }),
    ]);

    const result = deriveKLMInputsFromTrial(trial);
    for (const value of Object.values(result)) {
      expect(typeof value === "number" || value === null).toBe(true);
    }
  });
});
