import { listStoredTrialIds, loadTrial } from "@/lib/persistence";
import type { Trial } from "@/types/domain";

/**
 * Most-recently-started trial first. `startedAt` is null only for a
 * trial that never left READY — treated as oldest (0) rather than
 * excluded, so it still appears in a full listing.
 */
export function sortTrialsByRecency(trials: Trial[]): Trial[] {
  return [...trials].sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0));
}

/**
 * Loads every trial stored in this browser session, sorted most-recent
 * first. Used by the researcher-facing /results trial-history list —
 * never imported by anything under components/experiment or
 * app/experiment.
 */
export function loadAllStoredTrials(): Trial[] {
  const ids = listStoredTrialIds();
  const trials = ids.map((id) => loadTrial(id)).filter((t): t is Trial => t !== null);
  return sortTrialsByRecency(trials);
}
