import type { ValidAnalysisResult } from "@/types/domain";
import { Panel } from "@/components/ui/Panel";
import { MetricCard } from "@/components/ui/MetricCard";

/**
 * Plain counts, each labeled for exactly what it is. This component
 * makes no claim about whether any of these values explain the gap
 * between actual and predicted time — see
 * docs/klm-methodology.md §9/§10: interpretation belongs to a human
 * reading these numbers alongside the comparison above, not to this
 * component.
 */
export function ObservedBehaviorPanel({ analysis }: { analysis: ValidAnalysisResult }) {
  return (
    <Panel className="flex flex-col gap-3">
      <h2 className="text-h2 text-text">Observed behavior</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <MetricCard label="Clicks" value={String(analysis.clicks)} />
        <MetricCard label="Keystrokes" value={String(analysis.keystrokes)} />
        <MetricCard label="Corrections" value={String(analysis.corrections)} />
        <MetricCard label="Validation errors" value={String(analysis.validationErrors)} />
        <MetricCard label="Off-task interactions" value={String(analysis.offTaskInteractions)} />
        <MetricCard label="Submit attempts" value={String(analysis.submitAttempts)} />
      </div>
    </Panel>
  );
}
