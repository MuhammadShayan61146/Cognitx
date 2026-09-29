import type { Trial, AnalysisResult } from "@/types/domain";
import { buildKLMSequence, calculateKLM, deriveKLMInputsFromTrial, type KLMResult } from "@/lib/klm";
import { analyzeTrial } from "@/lib/analytics";
import { KLM_STANDARD_V1 } from "@/config/klm-parameters";
import { LOGIN_TASK_KLM_DECOMPOSITION } from "@/experiments/login-task/klm-decomposition";

export interface TrialResultsBundle {
  trial: Trial;
  klmResult: KLMResult;
  analysis: AnalysisResult;
}

/**
 * The one place Trial -> KLMResult -> AnalysisResult composition
 * happens for presentation (Phase J). Pure aside from reading data
 * already present on `trial` — no React, no DOM, no sessionStorage
 * IO (loading the trial is the caller's job; see
 * components/results/ResultsWorkspace.tsx).
 *
 * Currently hardwired to the Login Task's decomposition + parameter
 * set — the same "one experiment for now" pattern as
 * components/experiment/ParticipantTask.tsx. A second experiment
 * would need this to dispatch by `trial.experimentId` rather than
 * assuming login-task; not built now because there is only one
 * experiment to dispatch to.
 *
 * A KLMResult is computed regardless of trial status (even for a
 * ready/running/cancelled trial — the formula is well-defined for any
 * keystroke counts, including zero). This is deliberate: it lets
 * `analyzeTrial`'s own status checks (checked before anything
 * numeric) produce the most specific invalid reason
 * ("trial_cancelled", "trial_incomplete") rather than a less useful
 * "missing_klm_result" — see docs/architecture.md's Phase J section.
 */
export function prepareTrialResults(trial: Trial): TrialResultsBundle {
  const derived = deriveKLMInputsFromTrial(trial);

  const sequence = buildKLMSequence(
    LOGIN_TASK_KLM_DECOMPOSITION,
    {
      usernameKeystrokes: derived.usernameKeystrokes,
      passwordKeystrokes: derived.passwordKeystrokes,
    },
    trial.id
  );

  const klmResult = calculateKLM({
    sequence,
    parameterSet: KLM_STANDARD_V1,
    measuredResponseTimeMs: derived.measuredResponseTimeMs,
  });

  const analysis = analyzeTrial(trial, klmResult);

  return { trial, klmResult, analysis };
}
