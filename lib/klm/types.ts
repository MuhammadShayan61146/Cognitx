/**
 * KLM domain types.
 *
 * Authoritative source for what these types must represent:
 * docs/klm-methodology.md. Do not add a field or a number here that
 * isn't traceable to that document.
 *
 * Design note (Phase H): a KLMOperator (used inside KLMSequence)
 * deliberately carries NO time value — only `code`, `label`, `count`.
 * Resolving a count against a specific KLMParameterSet's operator
 * times is calculateKLM's job, not something baked into the
 * sequence. This is what makes a KLMResult reproducible from
 * (KLMSequence, parameterSetId) alone (Phase B §13), and what would
 * let the same sequence be evaluated against a different parameter
 * set later (e.g. the alternative M=1.35s set docs/klm-methodology.md
 * §14 leaves open) without rebuilding the sequence.
 */

export type KLMOperatorCode = "M" | "P" | "B" | "K" | "H" | "R";

/** One step (or aggregated group) in a KLM sequence — a code, a
 * human-readable label, and how many times it occurs. No time value. */
export interface KLMOperator {
  code: KLMOperatorCode;
  label: string;
  count: number;
}

/**
 * An ordered, researcher-authored operator sequence — see
 * docs/klm-methodology.md §4 for the Login Task's specific sequence.
 * NOT auto-derived from raw participant events (Phase B §14 /
 * docs/klm-methodology.md §5): observed events are evidence about
 * what a participant did; they inform *counts* (e.g. how many
 * keystrokes), never the sequence's shape or the presence/placement
 * of M/P/B/H steps.
 */
export interface KLMSequence {
  operators: KLMOperator[];
  sourceTrialId: string;
  taskModelVersion: string;
}

/**
 * A named, versioned set of operator time assumptions, each with its
 * own citation. R is deliberately never a key in `operatorTimesMs` —
 * per docs/klm-methodology.md §7, system response time is measured
 * per trial, never a fixed constant.
 */
export interface KLMParameterSet {
  id: string;
  label: string;
  operatorTimesMs: Partial<Record<Exclude<KLMOperatorCode, "R">, number>>;
  /** Citation/source per operator value, so every number is
   * individually traceable — see docs/klm-methodology.md §13. */
  sources: Partial<Record<Exclude<KLMOperatorCode, "R">, string>>;
}

/** A resolved, explainable breakdown line: a KLMOperator plus the
 * specific parameter value and subtotal calculateKLM resolved it to. */
export interface KLMOperatorBreakdownEntry extends KLMOperator {
  unitTimeMs: number;
  subtotalMs: number;
}

export interface KLMResult {
  sequence: KLMSequence;
  parameterSetId: string;
  /**
   * T_KLM — sum of all baseline operator subtotals (M+P+B+H+K only).
   * Deliberately excludes R — see `measuredResponseTimeMs` and
   * docs/klm-methodology.md §7. This is "the prediction"; R is
   * reported alongside it, never inside it.
   */
  predictedExecutionTimeMs: number;
  /**
   * R for this trial. `null` when not supplied/measurable — NEVER a
   * fabricated constant or a silent 0. See docs/klm-methodology.md §7.
   */
  measuredResponseTimeMs: number | null;
  /** One entry per operator code present in the sequence (M, P, B, H,
   * K — never R; see the engine's guard against R appearing in a
   * sequence). Ordered per docs/klm-methodology.md §2's operator
   * order, not sequence order. */
  breakdown: KLMOperatorBreakdownEntry[];
  /** Short, human-readable notes making this calculation's modeling
   * assumptions explicit inline with the result — not a substitute
   * for docs/klm-methodology.md, a pointer back to it. */
  assumptions: string[];
}

/**
 * How many times each count-dependent step in a template resolves.
 * "fixed" steps (M, P, B, H in the Login Task) always occur a fixed
 * number of times per the researcher's method; "usernameKeystrokes"/
 * "passwordKeystrokes" steps get their count substituted from
 * observed, privacy-safe keystroke counts at sequence-build time —
 * never from raw field content.
 */
export type TaskDecompositionCountSource =
  | "fixed"
  | "usernameKeystrokes"
  | "passwordKeystrokes";

export interface TaskDecompositionStep {
  code: KLMOperatorCode;
  label: string;
  countSource: TaskDecompositionCountSource;
  /** Required and only meaningful when countSource is "fixed". */
  fixedCount?: number;
}

/**
 * Researcher-authored mapping from an experiment's expected
 * interaction flow to an ordered template of KLM steps. This is the
 * artifact docs/klm-methodology.md §4 documents in prose/table form —
 * the two must never drift apart.
 */
export interface TaskDecompositionTemplate {
  id: string;
  experimentId: string;
  version: string;
  steps: TaskDecompositionStep[];
}

export interface CalculateKLMInput {
  sequence: KLMSequence;
  parameterSet: KLMParameterSet;
  /** R for this trial, if available. Optional/nullable — calculateKLM
   * never defaults this to 0 or invents a value. */
  measuredResponseTimeMs?: number | null;
}

export type KLMEngine = (input: CalculateKLMInput) => KLMResult;
