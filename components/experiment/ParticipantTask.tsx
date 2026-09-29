import { LoginSimulatedApp } from "@/components/experiment/LoginSimulatedApp";
import type { InteractionEventType } from "@/lib/events";
import type { ExperimentEvent } from "@/types/domain";

export interface ParticipantTaskProps {
  onTaskComplete: () => void;
  onEvent: (type: InteractionEventType, target: string, metadata?: ExperimentEvent["metadata"]) => void;
}

/**
 * Renders the simulated app-under-test for the active experiment.
 * Currently hardwired to the login task — once a second experiment
 * exists, this becomes a small dispatch by experimentId rather than
 * a direct import, but building that registry now (for one
 * experiment) would be the premature abstraction the brief warns
 * against.
 */
export function ParticipantTask({ onTaskComplete, onEvent }: ParticipantTaskProps) {
  return <LoginSimulatedApp onTaskComplete={onTaskComplete} onEvent={onEvent} />;
}
