import { Panel } from "@/components/ui/Panel";
import { ExperimentRunner } from "@/components/experiment/ExperimentRunner";
import { loginTaskDefinition } from "@/experiments/login-task";

/**
 * PARTICIPANT-FACING ROUTE.
 *
 * Structural boundary: this route (and everything it imports) must
 * never import from lib/klm, lib/analytics, or any results/observer
 * component. That import boundary is what prevents the observer
 * effect (Phase B §5) — enforced here by simply not importing those
 * modules, not by hiding UI with CSS. ExperimentRunner and its
 * children (TaskInstructions, ParticipantTask, TaskControls,
 * CompletionState) hold to the same rule.
 */
export default async function ExperimentPage({
  params,
}: {
  params: Promise<{ experimentId: string }>;
}) {
  const { experimentId } = await params;
  if (experimentId !== loginTaskDefinition.id) {
    return (
      <div className="mx-auto max-w-[640px] px-4 py-12">
        <Panel>
          <p className="text-body text-text-muted">
            No experiment found for id &ldquo;{experimentId}&rdquo;.
          </p>
        </Panel>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[640px] px-4 py-12">
      <ExperimentRunner definition={loginTaskDefinition} />
    </div>
  );
}
