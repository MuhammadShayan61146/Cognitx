import type { TrialResultsBundle } from "./prepareTrialResults";

/**
 * Export builders. Pure string-producing functions — no DOM, no
 * download triggering (see lib/utils/download.ts for that). Every
 * value written here already came from `Trial`/`KLMResult`/
 * `AnalysisResult`, which structurally cannot carry a raw credential
 * (see lib/events/instrumentation.ts, LoginSimulatedApp.tsx) — no
 * additional redaction happens here because none is needed.
 *
 * `exportedAt` uses `new Date().toISOString()`: this is metadata
 * about the export action itself, not a modeling calculation, so the
 * determinism rule that governs `calculateKLM`/`analyzeTrial` does
 * not apply here.
 */

/** Full-fidelity JSON for one trial: trial (incl. events), KLM
 * sequence/result, and the analysis — everything needed to reproduce
 * or audit this trial's numbers outside the app. */
export function buildTrialJSON(bundle: TrialResultsBundle): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      trial: bundle.trial,
      klmResult: bundle.klmResult,
      analysis: bundle.analysis,
    },
    null,
    2
  );
}

/** Full-fidelity JSON for every stored trial in the session. */
export function buildSessionJSON(bundles: TrialResultsBundle[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      trialCount: bundles.length,
      trials: bundles.map((b) => ({ trial: b.trial, klmResult: b.klmResult, analysis: b.analysis })),
    },
    null,
    2
  );
}

const CSV_COLUMNS = [
  "trialId",
  "status",
  "startedAtMs",
  "completedAtMs",
  "actualCompletionTimeMs",
  "predictedExecutionTimeMs",
  "measuredResponseTimeMs",
  "signedPredictionErrorMs",
  "absolutePredictionErrorMs",
  "percentagePredictionError",
  "actualToPredictedRatio",
  "clicks",
  "keystrokes",
  "corrections",
  "validationErrors",
  "offTaskInteractions",
  "submitAttempts",
] as const;

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  // Quote whenever the value could otherwise be misread by a CSV parser.
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * One row per stored trial, regardless of status — a cancelled or
 * incomplete trial still gets a row (trialId + status), with every
 * metric column left blank rather than a fabricated 0. Suitable for
 * Excel or a `pd.read_csv`/`read.csv` import.
 */
export function buildMultiTrialCSV(bundles: TrialResultsBundle[]): string {
  const header = CSV_COLUMNS.join(",");
  const rows = bundles.map((bundle) => {
    const { trial, analysis } = bundle;
    const values: Record<(typeof CSV_COLUMNS)[number], string | number | null> = {
      trialId: trial.id,
      status: trial.status,
      startedAtMs: trial.startedAt,
      completedAtMs: trial.completedAt,
      actualCompletionTimeMs: null,
      predictedExecutionTimeMs: null,
      measuredResponseTimeMs: null,
      signedPredictionErrorMs: null,
      absolutePredictionErrorMs: null,
      percentagePredictionError: null,
      actualToPredictedRatio: null,
      clicks: null,
      keystrokes: null,
      corrections: null,
      validationErrors: null,
      offTaskInteractions: null,
      submitAttempts: null,
    };

    if (analysis.valid) {
      values.actualCompletionTimeMs = analysis.actualCompletionTimeMs;
      values.predictedExecutionTimeMs = analysis.predictedExecutionTimeMs;
      values.measuredResponseTimeMs = analysis.measuredResponseTimeMs;
      values.signedPredictionErrorMs = analysis.signedPredictionErrorMs;
      values.absolutePredictionErrorMs = analysis.absolutePredictionErrorMs;
      values.percentagePredictionError = analysis.percentagePredictionError;
      values.actualToPredictedRatio = analysis.actualToPredictedRatio;
      values.clicks = analysis.clicks;
      values.keystrokes = analysis.keystrokes;
      values.corrections = analysis.corrections;
      values.validationErrors = analysis.validationErrors;
      values.offTaskInteractions = analysis.offTaskInteractions;
      values.submitAttempts = analysis.submitAttempts;
    }

    return CSV_COLUMNS.map((col) => csvCell(values[col])).join(",");
  });

  return [header, ...rows].join("\r\n");
}
