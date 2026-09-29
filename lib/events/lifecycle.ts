import type { ExperimentEvent } from "@/types/domain";
import { generateId } from "@/lib/utils/id";

export type LifecycleEventType = "task_start" | "task_complete" | "task_cancelled";

/**
 * Creates one of the three controller-level lifecycle events. This
 * is intentionally the ONLY event-creation path in Phase E — no
 * click/keystroke/focus adapters exist yet (see the instrumentation
 * phase). `target` defaults to "system" because these events
 * describe a trial-level transition, not a UI element interaction.
 */
export function createLifecycleEvent(
  type: LifecycleEventType,
  timestamp: number,
  relativeTime: number,
  target = "system"
): ExperimentEvent {
  return {
    id: generateId("evt"),
    timestamp,
    relativeTime,
    type,
    target,
  };
}
