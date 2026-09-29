/**
 * Core domain types for CognitX, as approved in Phase B §6.
 *
 * These types establish the module boundary between three
 * categories of data that must remain distinguishable throughout
 * the codebase:
 *
 *  - OBSERVED  — ExperimentEvent, Trial, PerformanceMetrics, ErrorEvent
 *  - MODELED   — KLM types, which live in lib/klm/types.ts (deliberately
 *                NOT re-exported from here: keeping this file free of any
 *                lib/klm dependency keeps the participant-side import
 *                graph provably free of modeling code)
 *  - INTERPRETED — AnalysisResult
 *
 * No behavior (state transitions, KLM math, analytics calculations,
 * event capture) is implemented here — see lib/state-machine,
 * lib/klm, lib/analytics, lib/events for the (currently boundary-
 * only) modules that will own that logic in later phases.
 */

// ---------------------------------------------------------------
// Experiment definition
// ---------------------------------------------------------------

export interface ExperimentDefinition {
  id: string;
  title: string;
  objective: string;
  taskDescription: string;
  /** Reference to this experiment's researcher-authored task model —
   * see lib/klm/types.ts TaskDecompositionTemplate. Kept as an id
   * here (not the object itself) to avoid a circular module
   * dependency between experiments/ and lib/klm/. */
  taskModelId: string;
}

// ---------------------------------------------------------------
// Observed data
// ---------------------------------------------------------------

export type EventType =
  | "task_start"
  | "click"
  | "key_down"
  | "focus"
  | "blur"
  | "navigation"
  | "submit"
  | "validation_error"
  | "correction"
  | "task_complete"
  | "task_cancelled";

/**
 * A single observed interaction event. Immutable once created —
 * appended to a Trial's event array, never mutated in place.
 *
 * `metadata` values are restricted to primitives so raw field
 * content (e.g. a typed password) can never be attached to an
 * event by construction — see Phase B §8.
 */
export interface ExperimentEvent {
  id: string;
  timestamp: number; // performance.now(), absolute
  relativeTime: number; // ms since task_start
  type: EventType;
  target: string; // e.g. "menu:login", "field:username"
  metadata?: Record<string, string | number | boolean>;
}

export type TrialStatus = "ready" | "running" | "completed" | "cancelled";

export interface Trial {
  id: string;
  experimentId: string;
  startedAt: number | null;
  completedAt: number | null;
  status: TrialStatus;
  events: ExperimentEvent[];
  /**
   * Null until full interaction instrumentation exists (a later
   * phase), not merely until the trial completes — see Phase E:
   * completion/cancellation are recorded via `status`/`completedAt`
   * alone; PerformanceMetrics fields (clicks, keystrokes, errors,
   * etc.) are never fabricated as 0 before they're actually
   * measured.
   */
  metrics: PerformanceMetrics | null;
}

export interface PerformanceMetrics {
  completionTimeMs: number;
  totalActions: number;
  clicks: number;
  keystrokes: number;
  errors: number;
  attempts: number;
  offTaskActions: number;
  success: boolean;
}

export type ErrorEventType =
  | "validation"
  | "correction"
  | "off_task"
  | "task_failure";

/**
 * Error taxonomy per Phase B §16 (refined per your Phase B review
 * note: prefer controlled categories over free-text detail). `code`
 * is a closed set of known reasons per type, not arbitrary text.
 */
export interface ErrorEvent {
  type: ErrorEventType;
  code: ErrorCode;
  timestamp: number;
}

export type ErrorCode =
  | "empty_field"
  | "invalid_format"
  | "backspace_correction"
  | "off_task_navigation"
  | "trial_abandoned";

// ---------------------------------------------------------------
// Interpreted data
// ---------------------------------------------------------------

/**
 * Why a trial could not be analyzed — used instead of fabricating any
 * numeric field. See docs/architecture.md's "Phase I" section and
 * docs/klm-methodology.md §9/§10.
 */
export type AnalysisValidityReason =
  | "trial_incomplete" // status is "ready" or "running" — no task_complete yet
  | "trial_cancelled" // status is "cancelled" — no actual completion time exists
  | "malformed_trial_timestamps" // status "completed" but startedAt/completedAt missing or non-monotonic (defensive)
  | "missing_klm_result"; // no KLMResult was supplied to compare against

export interface InvalidAnalysisResult {
  valid: false;
  trialId: string;
  reason: AnalysisValidityReason;
}

/**
 * A single-trial comparison of observed performance against a KLM
 * baseline prediction. Purely descriptive — see the field-level
 * comments on `analyzeTrial` in lib/analytics/engine.ts for what each
 * value does and does not imply. This type carries no causal claims,
 * no score, and no grade.
 */
export interface ValidAnalysisResult {
  valid: true;
  trialId: string;
  klmParameterSetId: string;

  /** completedAt - startedAt, from the trial's own authoritative
   * lifecycle timestamps — never recomputed from click/keystroke
   * counts or any other proxy. */
  actualCompletionTimeMs: number;
  /** T_KLM, copied from the supplied KLMResult. */
  predictedExecutionTimeMs: number;
  /** R, copied from the supplied KLMResult. Kept separate from both
   * of the above — never merged into either. */
  measuredResponseTimeMs: number | null;

  /** actual - predicted. Positive: actual took longer than the
   * baseline. Negative: actual took less time. Zero: they matched.
   * Descriptive only — not labeled good/bad. */
  signedPredictionErrorMs: number;
  absolutePredictionErrorMs: number;
  /** (actual - predicted) / predicted * 100. `null` when predicted is
   * 0 (division-by-zero guard) rather than Infinity/NaN. */
  percentagePredictionError: number | null;
  /** actual / predicted. `null` under the same guard. Not an
   * "efficiency" metric — a plain ratio. */
  actualToPredictedRatio: number | null;

  // Observed deviation counts — descriptive evidence only. Never used
  // to adjust predictedExecutionTimeMs, and never paired with an
  // automatic causal claim about why actual and predicted differ.
  clicks: number;
  keystrokes: number;
  corrections: number;
  validationErrors: number;
  offTaskInteractions: number;
  submitAttempts: number;
}

export type AnalysisResult = ValidAnalysisResult | InvalidAnalysisResult;
