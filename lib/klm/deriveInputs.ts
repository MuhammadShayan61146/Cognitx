import type { Trial } from "@/types/domain";
import type { KeystrokeCounts } from "./sequence";

export interface DerivedKLMInputs extends KeystrokeCounts {
  measuredResponseTimeMs: number | null;
}

/**
 * Extracts exactly what calculateKLM needs from a Trial's own event
 * log — nothing more. This is NOT the analytics engine: it computes
 * no PerformanceMetrics, no error rates, no comparisons. It only
 * counts already-sanitized events (per docs/klm-methodology.md §12,
 * every `key_down` event already carries a `character_class`
 * classification, never a raw character) and reads two existing
 * event timestamps to derive R. No new instrumentation is added or
 * required — every event this function reads was already captured
 * in Phase G.
 *
 * Per docs/klm-methodology.md §6/§9/§11 (the baseline excludes
 * errors/corrections), only `key_down` events classified
 * "printable" count toward the keystroke totals — a "backspace"
 * classification is a correction, which is observed deviation data,
 * never a baseline KLM K operator.
 */
export function deriveKLMInputsFromTrial(trial: Trial): DerivedKLMInputs {
  let usernameKeystrokes = 0;
  let passwordKeystrokes = 0;

  for (const event of trial.events) {
    if (event.type !== "key_down") continue;
    if (event.metadata?.character_class !== "printable") continue; // excludes backspace/other

    if (event.target === "field:username") {
      usernameKeystrokes += 1;
    } else if (event.target === "field:password") {
      passwordKeystrokes += 1;
    }
  }

  return {
    usernameKeystrokes,
    passwordKeystrokes,
    measuredResponseTimeMs: deriveMeasuredResponseTimeMs(trial),
  };
}

/**
 * R = time between the Submit click and task_complete, per
 * docs/klm-methodology.md §7. Returns null (never a fabricated 0 or
 * any other invented value) whenever either event is missing, or if
 * the computed value would be negative (defensive — should not occur
 * given the controller's event ordering, but this function never
 * reports a measurement it cannot support).
 */
function deriveMeasuredResponseTimeMs(trial: Trial): number | null {
  const submitClick = trial.events.find(
    (event) => event.type === "click" && event.target === "button:submit"
  );
  const completion = trial.events.find((event) => event.type === "task_complete");

  if (!submitClick || !completion) return null;

  const responseMs = completion.relativeTime - submitClick.relativeTime;
  return responseMs >= 0 ? responseMs : null;
}
