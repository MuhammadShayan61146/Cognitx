import Link from "next/link";
import type { Trial } from "@/types/domain";
import { Panel } from "@/components/ui/Panel";
import { StatusPill } from "@/components/ui/StatusPill";

/**
 * RESEARCHER-FACING. Presentational only — `trials` is loaded and
 * sorted by the caller (MultiTrialWorkspace) so this list, the
 * multi-trial summary, and the export controls all render from one
 * consistent snapshot instead of three independent sessionStorage
 * reads.
 */
export function TrialHistoryList({ trials }: { trials: Trial[] }) {
  if (trials.length === 0) {
    return (
      <Panel>
        <p className="text-body text-text-muted">
          No trials are stored in this browser session yet. Run a trial from the Lab, then
          return here to review it.
        </p>
      </Panel>
    );
  }

  return (
    <Panel className="flex flex-col gap-3">
      <h2 className="text-h2 text-text">Trial history (this browser session)</h2>
      <ul className="flex flex-col gap-2">
        {trials.map((trial) => (
          <li key={trial.id} className="flex items-center justify-between gap-3 border-b border-border pb-2">
            <div className="flex items-center gap-2">
              <StatusPill status={trial.status} />
              <span className="text-meta text-text-faint">{trial.id}</span>
            </div>
            <Link href={`/results/${trial.id}`} className="text-body text-navy underline">
              View results
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
