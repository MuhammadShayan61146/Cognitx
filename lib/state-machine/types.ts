/**
 * Experiment state machine module boundary (Phase D scope only).
 *
 * Defines the valid states and transition shape approved in
 * Phase B §10. No transition logic, guards, or reducer is
 * implemented here — that belongs to the experiment engine phase.
 */
import type { TrialStatus } from "@/types/domain";

export type { TrialStatus };

export type StateTransitionEvent =
  | "BEGIN_TASK" // READY -> RUNNING, also fires task_start
  | "COMPLETE" // RUNNING -> COMPLETED
  | "CANCEL" // RUNNING -> CANCELLED
  | "RESET"; // ANY -> READY

/**
 * The transition table's shape lives here; the actual table and the
 * transition()/canTransition() functions are implemented in
 * ./machine.ts, kept separate so this file stays pure type
 * declarations.
 */
export type TransitionTable = Record<
  TrialStatus,
  Partial<Record<StateTransitionEvent, TrialStatus>>
>;
