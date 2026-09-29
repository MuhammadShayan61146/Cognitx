"use client";

import { useCallback, useRef, useState } from "react";
import type { ExperimentDefinition, Trial, ExperimentEvent } from "@/types/domain";
import {
  createReadyTrial,
  beginTask,
  completeTask,
  cancelTask,
  resetTrial,
  recordInteractionEvent,
} from "@/lib/experiment";
import type { InteractionEventType } from "@/lib/events";
import { saveTrial } from "@/lib/persistence";
import { TaskInstructions } from "@/components/experiment/TaskInstructions";
import { TaskControls } from "@/components/experiment/TaskControls";
import { ParticipantTask } from "@/components/experiment/ParticipantTask";
import { CompletionState } from "@/components/experiment/CompletionState";

/**
 * Orchestrates the participant experience. Deliberately thin: every
 * call here delegates to lib/experiment/controller for the actual
 * transition + event logic (Phase E §1/§12 — "avoid putting the
 * state machine itself inside a component"). This component's only
 * job is to hold the current Trial, call the controller, and render
 * the screen that matches trial.status.
 *
 * PARTICIPANT/RESEARCHER BOUNDARY: note what this file does NOT
 * import — no lib/klm, no lib/analytics, no results components. See
 * docs/architecture.md.
 */
export function ExperimentRunner({ definition }: { definition: ExperimentDefinition }) {
  const [trial, setTrial] = useState<Trial>(() => createReadyTrial(definition.id));

  /**
   * Mirrors `trial` synchronously. `trial` (the state value read in
   * this render's closure) is not guaranteed to reflect a just-applied
   * update until the next render — but a single synchronous handler
   * (e.g. Submit, which fires a `click` interaction event and then,
   * if valid, `completeTask` in the same call) can invoke
   * `applyControllerUpdate` twice before that re-render happens. Both
   * calls read from and write to this ref, so the second call always
   * sees the first call's result. This is the fix for the Phase G
   * stale-closure problem, carried forward into this patch.
   */
  const trialRef = useRef(trial);

  /**
   * The ONLY place a controller operation is invoked from this
   * component. Deliberately NOT implemented as `setTrial(current =>
   * ...)`: a function passed to setState is a React internal that
   * Strict Mode may invoke more than once in development specifically
   * to surface impurities, and controller operations here call
   * performance.now(), generate event ids, and append events — none of
   * that is safe to run twice as a side effect of a React
   * implementation detail.
   *
   * Instead: `updater` is called exactly once, as an ordinary function
   * call, entirely outside of anything React re-invokes. Its result
   * (`next`) is a plain, already-computed value — `setTrial(next)`
   * receives a value, never a function — and `saveTrial` runs after,
   * also outside any function passed to setState. Nothing here is a
   * React state updater; it's a plain callback that happens to call
   * `setTrial` once with a value.
   */
  const applyControllerUpdate = useCallback((updater: (current: Trial) => Trial) => {
    const next = updater(trialRef.current);
    trialRef.current = next;
    setTrial(next);
    saveTrial(next);
  }, []);

  const handleBegin = useCallback(() => {
    applyControllerUpdate(beginTask);
  }, [applyControllerUpdate]);

  const handleComplete = useCallback(() => {
    applyControllerUpdate(completeTask);
  }, [applyControllerUpdate]);

  const handleCancel = useCallback(() => {
    applyControllerUpdate(cancelTask);
  }, [applyControllerUpdate]);

  const handleReset = useCallback(() => {
    applyControllerUpdate((current) => resetTrial(definition.id, current.status));
  }, [applyControllerUpdate, definition.id]);

  const handleEvent = useCallback(
    (type: InteractionEventType, target: string, metadata?: ExperimentEvent["metadata"]) => {
      applyControllerUpdate((current) => recordInteractionEvent(current, type, target, metadata));
    },
    [applyControllerUpdate]
  );

  if (trial.status === "completed" || trial.status === "cancelled") {
    return <CompletionState trial={trial} onReset={handleReset} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {trial.status === "ready" && <TaskInstructions definition={definition} />}
      {trial.status === "running" && (
        <ParticipantTask onTaskComplete={handleComplete} onEvent={handleEvent} />
      )}
      <TaskControls status={trial.status} onBegin={handleBegin} onCancel={handleCancel} />
    </div>
  );
}
