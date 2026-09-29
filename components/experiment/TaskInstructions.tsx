import type { ExperimentDefinition } from "@/types/domain";
import { Panel } from "@/components/ui/Panel";

export function TaskInstructions({ definition }: { definition: ExperimentDefinition }) {
  return (
    <Panel className="flex flex-col gap-3">
      <h1 className="text-h1 text-text">{definition.title}</h1>
      <p className="text-body text-text-muted">{definition.taskDescription}</p>
      <p className="text-meta text-text-faint">
        Timing begins only once you select &ldquo;Begin Task&rdquo; below — take
        as long as you need to read these instructions first.
      </p>
    </Panel>
  );
}
