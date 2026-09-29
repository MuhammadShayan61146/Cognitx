import Link from "next/link";
import type { ValidAnalysisResult } from "@/types/domain";
import { Panel } from "@/components/ui/Panel";
import { DataTable } from "@/components/ui/DataTable";
import { formatMs, formatSignedMs, formatPercent } from "@/lib/utils/formatTime";

/**
 * One row per valid completed trial, reading fields directly off each
 * ValidAnalysisResult — no recalculation. Answers the "trial-by-trial
 * actual vs predicted comparison" requirement as a table (chart-free,
 * per the "every visualization must answer a research question, avoid
 * decorative charts" guidance — a table already answers this one).
 */
export function TrialComparisonTable({ analyses }: { analyses: ValidAnalysisResult[] }) {
  return (
    <Panel className="flex flex-col gap-3">
      <h2 className="text-h2 text-text">Trial-by-trial comparison</h2>
      <DataTable
        caption="Actual vs. predicted completion time and signed error for every valid completed trial"
        rowKey={(row) => row.trialId}
        columns={[
          {
            key: "trialId",
            header: "Trial",
            render: (row) => (
              <Link href={`/results/${row.trialId}`} className="text-navy underline">
                {row.trialId}
              </Link>
            ),
          },
          { key: "actual", header: "Actual", numeric: true, render: (row) => formatMs(row.actualCompletionTimeMs) },
          { key: "predicted", header: "Predicted", numeric: true, render: (row) => formatMs(row.predictedExecutionTimeMs) },
          { key: "signedError", header: "Signed error", numeric: true, render: (row) => formatSignedMs(row.signedPredictionErrorMs) },
          { key: "pctError", header: "% error", numeric: true, render: (row) => formatPercent(row.percentagePredictionError) },
        ]}
        rows={analyses}
        emptyMessage="No valid completed trials yet."
      />
    </Panel>
  );
}
