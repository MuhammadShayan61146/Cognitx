import type { EventType } from "@/types/domain";

/**
 * The subset of EventType that Phase G's instrumentation actually
 * emits, per docs/klm-methodology.md §12. "navigation", "submit", and
 * "correction" stay declared in the EventType union (types/domain.ts)
 * for a possible future experiment that needs finer distinctions, but
 * are deliberately unused here: the methodology's decision was to
 * represent navigation/submit as `click` events (distinguished by
 * `target`) and corrections as `key_down` events (distinguished by
 * `metadata.character_class`), to avoid double-counting one physical
 * action as two events.
 */
export type InteractionEventType = Extract<
  EventType,
  "click" | "key_down" | "focus" | "blur" | "validation_error"
>;

export type CharacterClass = "printable" | "backspace" | "other";

/**
 * Classifies a KeyboardEvent's `key` into one of three privacy-safe
 * buckets. This is the ONE place a raw key value is ever read in this
 * codebase — the caller must use only the returned classification and
 * let `key` go out of scope. Never pass the original `key` string into
 * an ExperimentEvent or any persisted value.
 */
export function classifyKey(key: string): CharacterClass {
  if (key === "Backspace" || key === "Delete") return "backspace";
  // A single-character `key` value (e.g. "a", "5", "@") represents a
  // printable character. Multi-character values ("Shift", "Tab",
  // "Enter", "ArrowLeft", ...) are control/navigation keys.
  if (key.length === 1) return "printable";
  return "other";
}
