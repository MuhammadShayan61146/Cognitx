import { Panel } from "@/components/ui/Panel";
import { MetricCard } from "@/components/ui/MetricCard";
import { formatMs } from "@/lib/utils/formatTime";

export function ResponseTimePanel({ measuredResponseTimeMs }: { measuredResponseTimeMs: number | null }) {
  return (
    <Panel className="flex flex-col gap-3">
      <h2 className="text-h2 text-text">Measured system response (R)</h2>
      <p className="text-meta text-text-faint">
        R is measured per trial, not a fixed assumption, and is never added to the KLM
        baseline above (M + P + B + H + K). See docs/klm-methodology.md §7.
      </p>
      <MetricCard
        label="Measured system response (R)"
        value={measuredResponseTimeMs === null ? "Not available" : formatMs(measuredResponseTimeMs)}
      />
    </Panel>
  );
}
