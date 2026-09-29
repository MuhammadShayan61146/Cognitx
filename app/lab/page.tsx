import Link from "next/link";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { loginTaskDefinition } from "@/experiments/login-task";

/**
 * PARTICIPANT-FACING: experiment launcher only. Per the Phase J
 * integration-hardening review, this route must not surface
 * researcher trial history — that now lives on /results. This file
 * imports nothing from components/results, lib/klm, or
 * lib/analytics.
 */
export default function LabPage() {
  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-6 px-4 py-12">
      <div>
        <h1 className="text-h1 text-text">Experiment Lab</h1>
        <p className="mt-1 text-body text-text-muted">
          Select an experiment to view its objective and begin a trial.
        </p>
      </div>

      <Panel className="flex flex-col gap-3">
        <div>
          <h2 className="text-h2 text-text">{loginTaskDefinition.title}</h2>
          <p className="mt-1 text-body text-text-muted">
            {loginTaskDefinition.objective}
          </p>
        </div>
        <p className="text-meta text-text-faint">
          {loginTaskDefinition.taskDescription}
        </p>
        <div>
          <Link href={`/experiment/${loginTaskDefinition.id}`}>
            <Button variant="primary">Begin</Button>
          </Link>
        </div>
      </Panel>

      <p className="text-meta text-text-faint">
        Additional experiments (menu navigation, form completion) will appear
        here once the experiment engine supports them — see the roadmap in
        the README.
      </p>
    </div>
  );
}
