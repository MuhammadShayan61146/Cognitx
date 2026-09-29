/**
 * Events module boundary. Lifecycle event creation is implemented in
 * ./lifecycle (task_start/task_complete/task_cancelled); interaction
 * event helpers (key classification, the InteractionEventType union)
 * are in ./instrumentation, per the Phase G contract in
 * docs/klm-methodology.md §12. Interaction events themselves are
 * built by lib/experiment/controller.ts's recordInteractionEvent, to
 * keep trial-mutating event creation in one place alongside
 * beginTask/completeTask/cancelTask.
 */
export * from "./types";
export * from "./lifecycle";
export * from "./instrumentation";
