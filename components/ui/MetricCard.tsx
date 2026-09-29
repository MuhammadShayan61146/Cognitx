import { Panel } from "@/components/ui/Panel";

export interface MetricCardProps {
  label: string;
  value: string;
  helpText?: string;
}

/**
 * Displays one measured or modeled value. `value` is pre-formatted
 * by the caller (this component has no knowledge of units or
 * precision) — keeps formatting decisions in one place: the
 * analytics/KLM modules that own the underlying numbers.
 */
export function MetricCard({ label, value, helpText }: MetricCardProps) {
  return (
    <Panel className="flex flex-col gap-1">
      <span className="text-meta uppercase tracking-wide text-text-muted">
        {label}
      </span>
      <span className="font-numeric text-2xl text-text">{value}</span>
      {helpText && <span className="text-meta text-text-faint">{helpText}</span>}
    </Panel>
  );
}
