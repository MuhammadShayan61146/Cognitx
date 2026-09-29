"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Panel } from "@/components/ui/Panel";
import { DataTable } from "@/components/ui/DataTable";
import { formatMs } from "@/lib/utils/formatTime";

interface ComparisonRow {
  label: string;
  ms: number;
}

/**
 * The chart is decorative/supplementary — the DataTable below it
 * carries the same two numbers in an always-legible form, per the
 * design system's "every chart ships with an adjacent data table"
 * rule and the accessibility requirement that the underlying
 * representation remain available even if the chart can't be
 * interpreted. Colors distinguish Actual/Predicted, but so does the
 * text label on every bar and table row — never color alone.
 */
export function ComparisonChart({
  actualMs,
  predictedMs,
}: {
  actualMs: number;
  predictedMs: number;
}) {
  const rows: ComparisonRow[] = [
    { label: "Actual (observed)", ms: actualMs },
    { label: "Predicted (KLM baseline)", ms: predictedMs },
  ];
  const chartData = rows.map((r) => ({ name: r.label, seconds: Number((r.ms / 1000).toFixed(2)) }));

  return (
    <Panel className="flex flex-col gap-4">
      <h2 className="text-h2 text-text">Actual vs. predicted completion time</h2>

      <div
        role="img"
        aria-label={`Actual completion time ${formatMs(actualMs)} versus KLM predicted execution time ${formatMs(predictedMs)}`}
        className="h-56 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 24, right: 24, top: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
              tickFormatter={(v) => `${v}s`}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={150}
              tick={{ fill: "var(--color-text)", fontSize: 12 }}
            />
            <Tooltip
              formatter={(value) => [`${value}s`, "Time"]}
              contentStyle={{ background: "var(--color-panel-elevated)", border: "1px solid var(--color-border)" }}
            />
            <Bar dataKey="seconds" radius={4}>
              {chartData.map((_, index) => (
                <Cell key={index} fill={index === 0 ? "var(--color-navy)" : "var(--color-predicted-series)"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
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
