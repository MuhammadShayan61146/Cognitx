import type { ValidAnalysisResult, Trial } from "@/types/domain";
import { Panel } from "@/components/ui/Panel";
import { StatusPill } from "@/components/ui/StatusPill";
import { MetricCard } from "@/components/ui/MetricCard";
import { formatMs, formatSignedMs, formatPercent, formatRatio } from "@/lib/utils/formatTime";

export function TrialSummaryPanel({
  trial,
  taskTitle,
  analysis,
}: {
  trial: Trial;
  taskTitle: string;
  analysis: ValidAnalysisResult | null;
}) {
  return (
    <Panel className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <StatusPill status={trial.status} />
        <h1 className="text-h1 text-text">{taskTitle}</h1>
      </div>
      <p className="text-meta text-text-faint">Trial ID: {trial.id}</p>

      {analysis && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard label="Actual completion time" value={formatMs(analysis.actualCompletionTimeMs)} />
          <MetricCard
            label="KLM predicted execution time"
            value={formatMs(analysis.predictedExecutionTimeMs)}
            helpText={`Parameter set: ${analysis.klmParameterSetId}`}
          />
          <MetricCard
            label="Signed prediction error"
            value={formatSignedMs(analysis.signedPredictionErrorMs)}
            helpText="Positive: actual took longer than modeled. Negative: actual was faster."
          />
          <MetricCard
            label="Absolute prediction error"
            value={formatMs(analysis.absolutePredictionErrorMs)}
          />
          <MetricCard
            label="Percentage prediction error"
            value={formatPercent(analysis.percentagePredictionError)}
          />
          <MetricCard label="Actual / predicted ratio" value={formatRatio(analysis.actualToPredictedRatio)} />
        </div>
      )}
    </Panel>
  );
}
