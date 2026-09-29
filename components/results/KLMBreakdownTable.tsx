import type { KLMResult } from "@/lib/klm";
import { Panel } from "@/components/ui/Panel";
import { DataTable } from "@/components/ui/DataTable";
import { formatMs } from "@/lib/utils/formatTime";

interface BreakdownRow {
  key: string;
  operator: string;
  label: string;
  count: string;
  unitTime: string;
  contribution: string;
}

/**
 * Renders klmResult.breakdown exactly as computed — this component
 * performs no arithmetic of its own beyond formatting (ms -> "x.xx s"
 * strings). The KLM engine (lib/klm/engine.ts) remains the single
 * source of truth for every number shown here.
 */
export function KLMBreakdownTable({ klmResult }: { klmResult: KLMResult }) {
  const rows: BreakdownRow[] = klmResult.breakdown.map((entry) => ({
    key: entry.code,
    operator: entry.code,
    label: entry.label,
    count: String(entry.count),
    unitTime: formatMs(entry.unitTimeMs),
    contribution: formatMs(entry.subtotalMs),
  }));

  const totalRow: BreakdownRow = {
    key: "total",
    operator: "",
    label: "T_KLM (sum of operator contributions)",
    count: "",
    unitTime: "",
    contribution: formatMs(klmResult.predictedExecutionTimeMs),
  };

  return (
    <Panel className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-h2 text-text">KLM operator breakdown</h2>
        <span className="text-meta text-text-faint">Parameter set: {klmResult.parameterSetId}</span>
      </div>

      <DataTable
        caption="KLM operator breakdown: operator, meaning, occurrence count, unit time, and contribution to the predicted execution time"
        rowKey={(row) => row.key}
        columns={[
          { key: "operator", header: "Operator", render: (row) => row.operator },
          { key: "label", header: "Meaning", render: (row) => row.label },
          { key: "count", header: "Count", numeric: true, render: (row) => row.count },
          { key: "unitTime", header: "Unit time", numeric: true, render: (row) => row.unitTime },
          { key: "contribution", header: "Contribution", numeric: true, render: (row) => row.contribution },
        ]}
        rows={[...rows, totalRow]}
      />

      {klmResult.assumptions.length > 0 && (
        <ul className="list-inside list-disc text-meta text-text-faint">
          {klmResult.assumptions.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
