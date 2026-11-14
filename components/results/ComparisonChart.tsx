"use client";

import { Panel } from "@/components/ui/Panel";
import { DataTable } from "@/components/ui/DataTable";
import { formatMs } from "@/lib/utils/formatTime";

interface ComparisonRow {
  label: string;
  ms: number;
  color: string;
}

/**
 * The bars are supplementary — the DataTable below carries the same
 * two numbers in an always-legible form. Colors distinguish
 * Actual/Predicted, but so does the text label on every bar and
 * table row — never color alone.
 */
export function ComparisonChart({
  actualMs,
  predictedMs,
}: {
  actualMs: number;
  predictedMs: number;
}) {
  const rows: ComparisonRow[] = [
    { label: "Actual (observed)", ms: actualMs, color: "var(--color-navy)" },
    { label: "Predicted (KLM baseline)", ms: predictedMs, color: "var(--color-predicted-series)" },
  ];
  const max = Math.max(actualMs, predictedMs) || 1;

  return (
    <Panel className="flex flex-col gap-4">
      <h2 className="text-h2 text-text">Actual vs. predicted completion time</h2>

      <div
        role="img"
        aria-label={`Actual completion time ${formatMs(actualMs)} versus KLM predicted execution time ${formatMs(predictedMs)}`}
        className="flex flex-col gap-3"
      >
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-3">
            <span className="w-44 shrink-0 text-body text-text">{r.label}</span>
            <div className="h-6 flex-1 rounded bg-border/30">
              <div
                className="h-6 rounded"
                style={{ width: `${(r.ms / max) * 100}%`, backgroundColor: r.color }}
              />
            </div>
            <span className="w-16 shrink-0 text-right text-body text-text-muted">
              {formatMs(r.ms)}
            </span>
          </div>
        ))}
      </div>

      <DataTable
        caption="Actual versus predicted completion time, in seconds"
        rowKey={(row) => row.label}
        columns={[
          { key: "label", header: "Series", render: (row) => row.label },
          { key: "value", header: "Time", numeric: true, render: (row) => formatMs(row.ms) },
        ]}
        rows={rows}
      />
    </Panel>
  );
}