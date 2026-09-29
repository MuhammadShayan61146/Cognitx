import type { TrialStatus } from "@/types/domain";
import { Button } from "@/components/ui/Button";

export interface TaskControlsProps {
  status: TrialStatus;
  onBegin: () => void;
  onCancel: () => void;
}

/**
 * No live numerical timer is rendered here (Phase E §4) — the
 * participant sees only a status-appropriate action, never a
 * counting clock.
 */
export function TaskControls({ status, onBegin, onCancel }: TaskControlsProps) {
  if (status === "ready") {
    return (
      <Button variant="primary" onClick={onBegin}>
        Begin Task
      </Button>
    );
  }

  if (status === "running") {
    return (
      <Button variant="secondary" onClick={onCancel}>
        Cancel Task
      </Button>
    );
  }

  return null;
}
