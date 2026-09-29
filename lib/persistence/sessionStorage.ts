import type { Trial } from "@/types/domain";

/**
 * Trial persistence (Phase E §8).
 *
 * Uses sessionStorage, per the Phase B/C decision — not localStorage,
 * no database, no backend. Each trial is stored under its own key so
 * a researcher can later list/load individual trials without parsing
 * one giant blob.
 *
 * PRIVACY: this module only ever serializes the `Trial` type from
 * types/domain.ts. That type has no field for raw username/password
 * values — ExperimentEvent.metadata only accepts primitive counts/
 * flags, and Phase E's LoginSimulatedApp never passes field values
 * up to the controller in the first place (see
 * components/experiment/LoginSimulatedApp.tsx). There is no code
 * path here that could leak a credential even if one were somehow
 * passed in, because JSON.stringify(trial) only ever sees the typed
 * Trial shape — but the real guarantee is upstream, at the point
 * events are created.
 */

const STORAGE_PREFIX = "cognitx:trial:";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";
}

export function saveTrial(trial: Trial): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.setItem(`${STORAGE_PREFIX}${trial.id}`, JSON.stringify(trial));
  } catch {
    // sessionStorage can fail (private browsing, storage quota). Not
    // fatal to the experiment itself — the in-memory trial state
    // (owned by the caller) remains the source of truth for the
    // current session either way.
  }
}

export function loadTrial(trialId: string): Trial | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${trialId}`);
    return raw ? (JSON.parse(raw) as Trial) : null;
  } catch {
    return null;
  }
}

export function listStoredTrialIds(): string[] {
  if (!isBrowser()) return [];
  const ids: string[] = [];
  for (let i = 0; i < window.sessionStorage.length; i += 1) {
    const key = window.sessionStorage.key(i);
    if (key?.startsWith(STORAGE_PREFIX)) {
      ids.push(key.slice(STORAGE_PREFIX.length));
    }
  }
  return ids;
}
