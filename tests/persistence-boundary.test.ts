import { describe, expect, it } from "vitest";
import { createReadyTrial, beginTask } from "@/lib/experiment";
import type { Trial } from "@/types/domain";

/**
 * ExperimentRunner.tsx is a React component and isn't exercised here
 * directly (this project deliberately has no jsdom/React Testing
 * Library dependency — see Phase B §24, which scoped UI/E2E testing
 * as optional and out of scope). What IS testable without React is
 * the invariant the corrective patch depends on: a "compute the next
 * value, then persist" function must call its updater exactly once
 * and must not persist until that computed value exists.
 *
 * This harness mirrors ExperimentRunner's `applyControllerUpdate`
 * shape exactly (same order of operations: call updater once, then
 * call the side effect), so a regression in that shape — e.g. someone
 * reintroducing the side effect inside a function passed to
 * `setState` — is the kind of change this test is meant to catch if
 * the same pattern is reused. The React wiring itself was verified by
 * manual inspection (see the Phase G-patch report), not by this test.
 */
function applyControllerUpdate(
  current: Trial,
  updater: (t: Trial) => Trial,
  persist: (t: Trial) => void
): Trial {
  const next = updater(current);
  persist(next);
  return next;
}

describe("applyControllerUpdate pattern", () => {
  it("calls the updater exactly once per invocation", () => {
    let updaterCallCount = 0;
    const trial = createReadyTrial("login-task");

    applyControllerUpdate(
      trial,
      (t) => {
        updaterCallCount += 1;
        return beginTask(t);
      },
      () => {}
    );

    expect(updaterCallCount).toBe(1);
  });

  it("persists only after the updater has produced a result (persist receives the NEXT value, not the input)", () => {
    const trial = createReadyTrial("login-task");
    // Collected into an array (not a `let x: Trial | null` assigned in
    // the callback): TypeScript narrows such a variable to `null` and
    // cannot see the closure's assignment, which fails the type check.
    const persisted: Trial[] = [];

    applyControllerUpdate(trial, beginTask, (t) => {
      persisted.push(t);
    });

    expect(persisted).toHaveLength(1);
    expect(persisted[0]?.status).toBe("running"); // the result of beginTask, not the READY input
    expect(persisted[0]?.id).toBe(trial.id);
  });

  it("persist is called exactly once per invocation (no double-write)", () => {
    let persistCallCount = 0;
    const trial = createReadyTrial("login-task");

    applyControllerUpdate(trial, beginTask, () => {
      persistCallCount += 1;
    });

    expect(persistCallCount).toBe(1);
  });
});
