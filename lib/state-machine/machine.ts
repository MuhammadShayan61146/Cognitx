import type { TrialStatus, StateTransitionEvent, TransitionTable } from "./types";

/**
 * The approved transition table (Phase E). An error during a running
 * task is NOT a terminal state — validation/recoverable interaction
 * problems stay inside RUNNING and never appear here, because they
 * aren't state transitions at all.
 */
export const TRANSITIONS: TransitionTable = {
  ready: {
    BEGIN_TASK: "running",
    RESET: "ready",
  },
  running: {
    COMPLETE: "completed",
    CANCEL: "cancelled",
    RESET: "ready",
  },
  completed: {
    RESET: "ready",
  },
  cancelled: {
    RESET: "ready",
  },
};

export class InvalidTransitionError extends Error {
  constructor(from: TrialStatus, event: StateTransitionEvent) {
    super(`Cannot apply "${event}" from state "${from}".`);
    this.name = "InvalidTransitionError";
  }
}

/** Returns the next state, or throws InvalidTransitionError. Pure — no side effects. */
export function transition(current: TrialStatus, event: StateTransitionEvent): TrialStatus {
  const next = TRANSITIONS[current][event];
  if (!next) {
    throw new InvalidTransitionError(current, event);
  }
  return next;
}

/** Non-throwing check, useful for UI code deciding whether to render a control as enabled. */
export function canTransition(current: TrialStatus, event: StateTransitionEvent): boolean {
  return TRANSITIONS[current][event] !== undefined;
}
