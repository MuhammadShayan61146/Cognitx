/**
 * Generates a prefixed unique id (e.g. "trial_...", "evt_..."). Uses
 * crypto.randomUUID() where available (all modern browsers and
 * Node 19+); falls back to a timestamp+random string otherwise so
 * this never throws in an older environment.
 */
export function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
