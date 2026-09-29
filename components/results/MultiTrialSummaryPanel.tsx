import type { MultiTrialSummary } from "@/lib/analytics";
import { Panel } from "@/components/ui/Panel";
import { MetricCard } from "@/components/ui/MetricCard";
import { Banner } from "@/components/ui/Banner";
import { formatMs, formatSignedMs } from "@/lib/utils/formatTime";

/**
 * Renders a MultiTrialSummary exactly as computed by
 * lib/analytics/multiTrial.ts — no aggregation happens here. `null`
 * (no valid completed trials yet) gets a real empty state, never a
 * zero-filled table.
 */
export function MultiTrialSummaryPanel({ summary }: { summary: MultiTrialSummary | null }) {
  if (!summary) {
    return (
      <Panel>
        <Banner tone="warning">
          No completed trials with a valid analysis yet. Run and complete a trial from the
          Lab to see completion-time and prediction-error statistics here.
        </Banner>
      </Panel>
    );
  }

  return (
    <Panel className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-h2 text-text">Session summary</h2>
        <span className="text-meta text-text-faint">
          Based on {summary.trialCount} valid completed trial{summary.trialCount === 1 ? "" : "s"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard label="Mean completion time" value={formatMs(summary.meanCompletionMs)} />
        <MetricCard label="Median completion time" value={formatMs(summary.medianCompletionMs)} />
        <MetricCard label="Min / max completion time" value={`${formatMs(summary.minCompletionMs)} / ${formatMs(summary.maxCompletionMs)}`} />
        <MetricCard
          label="Std. deviation (completion time)"
          value={summary.stdDevCompletionMs === null ? "Insufficient trials" : formatMs(summary.stdDevCompletionMs)}
          helpText={summary.stdDevCompletionMs === null ? "Requires at least 2 trials" : "Sample standard deviation (n-1)"}
        />
        <MetricCard label="Mean signed prediction error" value={formatSignedMs(summary.meanSignedPredictionErrorMs)} />
        <MetricCard label="Mean absolute prediction error" value={formatMs(summary.meanAbsolutePredictionErrorMs)} />
      </div>
    </Panel>
  );
}
