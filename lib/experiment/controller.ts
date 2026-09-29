import type { Trial, ExperimentEvent } from "@/types/domain";
import { generateId } from "@/lib/utils/id";
import { transition, InvalidTransitionError } from "@/lib/state-machine";
import { createLifecycleEvent, type InteractionEventType } from "@/lib/events";

export { InvalidTransitionError };

/**
 * Experiment controller (Phase E).
 *
 * Pure functions over Trial objects — no React, no DOM, no
 * component state. The UI calls these functions and re-renders from
 * their return value; it never mutates trial state directly or
 * re-implements a transition inline. This is what "avoid scattered
 * transition logic throughout UI components" (Phase E §1) means in
 * practice.
 *
 * Each function guards its own precondition (current status) before
 * delegating to the state machine, so a caller gets a clear error
 * ("cannot begin a trial that is already running") rather than a
 * silent no-op.
 */

/** Creates a fresh, unstarted trial for the given experiment. */
export function createReadyTrial(experimentId: string): Trial {
  return {
    id: generateId("trial"),
    experimentId,
    startedAt: null,
    completedAt: null,
    status: "ready",
    events: [],
    metrics: null,
  };
}

/**
 * Begin Task (Phase E §3): validates READY, captures the monotonic
 * timing zero-point via performance.now(), logs task_start, and
 * transitions to RUNNING. The participant's instruction-reading time
 * before this call is never included in any timing value, because
 * nothing is timestamped until this function runs.
 */
export function beginTask(trial: Trial): Trial {
  const status = transition(trial.status, "BEGIN_TASK");
  const now = performance.now();
  const event = createLifecycleEvent("task_start", now, 0);

  return {
    ...trial,
    status,
    startedAt: now,
    events: [...trial.events, event],
  };
}

/**
 * Completes a running trial. Per the "no invented metrics" rule
 * (Phase E §5), this does NOT populate PerformanceMetrics — only
 * completionTimeMs is derivable at this phase (from startedAt/
 * completedAt), and even that is left for a later display layer to
 * compute rather than duplicated here. `metrics` stays null until
 * real instrumentation exists.
 */
export function completeTask(trial: Trial): Trial {
  const status = transition(trial.status, "COMPLETE");
  if (trial.startedAt === null) {
    // Should be unreachable — RUNNING implies BEGIN_TASK already ran
    // and set startedAt — but guarded explicitly rather than assumed.
    throw new Error("Cannot complete a trial that has no startedAt timestamp.");
  }
  const now = performance.now();
  const relativeTime = now - trial.startedAt;
  const event = createLifecycleEvent("task_complete", now, relativeTime);

  return {
    ...trial,
    status,
    completedAt: now,
    events: [...trial.events, event],
  };
}

/** Cancels a running trial. Finalized (completedAt set) but status is "cancelled", not "completed". */
export function cancelTask(trial: Trial): Trial {
  const status = transition(trial.status, "CANCEL");
  const now = performance.now();
  const relativeTime = trial.startedAt !== null ? now - trial.startedAt : 0;
  const event = createLifecycleEvent("task_cancelled", now, relativeTime);

  return {
    ...trial,
    status,
    completedAt: now,
    events: [...trial.events, event],
  };
}

/**
 * Reset. Deliberately returns a brand-new Trial (new id) rather than
 * rewinding the same trial object in place: a completed/cancelled
 * trial is a finished record (and, from the persistence phase
 * onward, part of trial history) — starting over means starting a
 * new trial, not erasing the old one. The state machine's RESET
 * transition still governs the *validity* of resetting from any
 * given status; this function is what a UI "Run Another Trial"
 * action should call.
 */
export function resetTrial(experimentId: string, currentStatus: Trial["status"]): Trial {
  // Validates that RESET is legal from the current status (it always
  // is, per the approved transition table) before creating the new
  // trial — keeps this function honest about going through the
  // state machine rather than bypassing it.
  transition(currentStatus, "RESET");
  return createReadyTrial(experimentId);
}

/**
 * Records one interaction event (Phase G — see
 * docs/klm-methodology.md §12 for the full instrumentation contract).
 * Only legal while RUNNING — a click/keystroke/focus event outside an
 * active trial is a caller bug, not a state to silently accept.
 *
 * `metadata` is passed through as-is; per the contract, callers must
 * only ever pass primitive counts/classifications (e.g.
 * `{ character_class: "printable" }`, `{ code: "empty_field" }`) —
 * never raw field content. This function does not (and structurally
 * cannot) validate the *meaning* of metadata values, only their
 * shape (via the ExperimentEvent type) — the privacy guarantee is
 * upstream, in what the UI layer chooses to pass in.
 */
export function recordInteractionEvent(
  trial: Trial,
  type: InteractionEventType,
  target: string,
  metadata?: ExperimentEvent["metadata"]
): Trial {
  if (trial.status !== "running") {
    throw new Error(
      `Cannot record an interaction event while trial status is "${trial.status}" (must be "running").`
    );
  }
  if (trial.startedAt === null) {
    // Unreachable in practice (RUNNING implies startedAt is set by
    // beginTask), guarded explicitly rather than assumed.
    throw new Error("Cannot record an interaction event on a trial with no startedAt.");
  }

  const now = performance.now();
  const relativeTime = now - trial.startedAt;
  const event: ExperimentEvent = {
    id: generateId("evt"),
    timestamp: now,
    relativeTime,
    type,
    target,
    metadata,
  };

  return { ...trial, events: [...trial.events, event] };
}
