import type { ExperimentDefinition } from "@/types/domain";

/**
 * Experiment #1 definition. Metadata only — this is the object the
 * /lab selection screen renders. It intentionally contains no task
 * state, no success-condition function, and no rendering logic.
 * Those are implemented in the experiment engine phase, where they
 * can be built and tested against the state machine (lib/state-
 * machine) rather than half-implemented here.
 */
export const loginTaskDefinition: ExperimentDefinition = {
  id: "login-task",
  title: "Login Navigation & Completion Task",
  objective:
    "Measure observable interaction behavior while a participant navigates to a login screen, enters credentials, and submits the form.",
  taskDescription:
    "Starting from the application home screen, locate and open the Login screen, enter a username and password, and submit the form to complete the task.",
  // Authored in lib/klm — see experiments/login-task/klm-decomposition.ts
  // (LOGIN_TASK_KLM_DECOMPOSITION) for the actual researcher-authored
  // sequence, and docs/klm-methodology.md §4 for its justification.
  taskModelId: "login-task-v1",
};
