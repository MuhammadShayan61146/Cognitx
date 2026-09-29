/**
 * Event system module boundary (Phase D scope only).
 *
 * Defines the structured event schema. No DOM listeners, no browser
 * instrumentation, and no event capture logic are implemented here
 * — that belongs to the instrumentation phase. See Phase B §7/§8
 * and the original brief's privacy requirements.
 */
import type { EventType, ExperimentEvent } from "@/types/domain";

export type { EventType, ExperimentEvent };

/**
 * Contract every future instrumentation adapter (click, keydown,
 * focus, navigation) must satisfy: raw DOM data in, a sanitized
 * ExperimentEvent out. No adapter may pass a field's raw text value
 * through `metadata` — only primitive counts/flags are permitted by
 * the ExperimentEvent type itself (see types/domain.ts).
 */
export type EventAdapter<RawInput> = (raw: RawInput) => Omit<ExperimentEvent, "id" | "relativeTime">;
