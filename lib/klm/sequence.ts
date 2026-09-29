import type { KLMOperator, KLMSequence, TaskDecompositionStep, TaskDecompositionTemplate } from "./types";

/**
 * Privacy-safe keystroke counts — never raw field content. See
 * docs/klm-methodology.md §10 and lib/klm/deriveInputs.ts, which
 * derives these from a Trial's already-sanitized ExperimentEvents.
 */
export interface KeystrokeCounts {
  usernameKeystrokes: number;
  passwordKeystrokes: number;
}

/**
 * Expands a researcher-authored TaskDecompositionTemplate into a
 * concrete KLMSequence by resolving each step's count. This is
 * explicitly NOT deriving the sequence's shape from observed events
 * — the template (which steps exist, in what order, with what M/P/B/H
 * placement) is fixed and authored ahead of time; only the numeric
 * K-step counts come from data, per docs/klm-methodology.md §5/§6.
 */
export function buildKLMSequence(
  template: TaskDecompositionTemplate,
  counts: KeystrokeCounts,
  sourceTrialId: string
): KLMSequence {
  const operators: KLMOperator[] = template.steps.map((step) => ({
    code: step.code,
    label: step.label,
    count: resolveStepCount(step, counts),
  }));

  return {
    operators,
    sourceTrialId,
    taskModelVersion: template.version,
  };
}

function resolveStepCount(step: TaskDecompositionStep, counts: KeystrokeCounts): number {
  switch (step.countSource) {
    case "fixed":
      return step.fixedCount ?? 1;
    case "usernameKeystrokes":
      return counts.usernameKeystrokes;
    case "passwordKeystrokes":
      return counts.passwordKeystrokes;
    default: {
      // Exhaustiveness guard — a new TaskDecompositionCountSource
      // variant added without updating this function is a compile
      // error, not a silent wrong count.
      const exhaustiveCheck: never = step.countSource;
      throw new Error(`Unhandled countSource: ${exhaustiveCheck}`);
    }
  }
}
