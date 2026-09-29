import { cn } from "@/lib/utils/cn";
import type { TrialStatus } from "@/types/domain";

// Re-exported so consumers can import a status-pill-scoped alias
// without duplicating the type — this is exactly TrialStatus from
// the domain model, kept as one alias so the two never drift apart.
export type ExperimentStatus = TrialStatus;

const STATUS_CONFIG: Record<ExperimentStatus, { label: string; className: string }> = {
  ready: { label: "Ready", className: "bg-bg-subtle text-text-muted" },
  running: { label: "Running", className: "bg-warning-bg text-warning" },
  completed: { label: "Completed", className: "bg-success-bg text-success" },
  cancelled: { label: "Cancelled", className: "bg-bg-subtle text-text-faint" },
};

/**
 * Status is always communicated by color AND text label together —
 * never a bare colored dot. See Phase C §8 / §17 (accessibility).
 */
export function StatusPill({ status }: { status: ExperimentStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-meta font-bold",
        config.className
      )}
    >
      {config.label}
    </span>
  );
}
