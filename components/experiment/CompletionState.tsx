import type { Trial } from "@/types/domain";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";

/**
 * Participant-facing completion screen. Per the participant/
 * researcher boundary (Phase B §5 / Phase E §9), this shows only
 * "necessary status information" — a status pill and a plain
 * message — never a duration, a count, or anything KLM/analytics-
 * related. A researcher reviews the trial separately, at
 * /results/[trialId].
 */
export function CompletionState({ trial, onReset }: { trial: Trial; onReset: () => void }) {
  const isCompleted = trial.status === "completed";

  return (
    <Panel className="flex flex-col gap-3">
      <StatusPill status={trial.status} />
      <h2 className="text-h2 text-text">
        {isCompleted ? "Task complete" : "Task cancelled"}
      </h2>
      <p className="text-body text-text-muted">
        {isCompleted
          ? "Thank you — the task has been recorded. A researcher will review the results separately."
          : "The task was cancelled before completion."}
      </p>
      <div>
        <Button variant="secondary" onClick={onReset}>
          Run Another Trial
        </Button>
      </div>
    </Panel>
  );
}
