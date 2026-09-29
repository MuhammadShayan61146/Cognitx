import { ResultsWorkspace } from "@/components/results/ResultsWorkspace";

/**
 * RESEARCHER-FACING ROUTE.
 *
 * All loading and computation happens in ResultsWorkspace (a client
 * component, since sessionStorage is browser-only) via
 * lib/results/prepareTrialResults — this file only wires the dynamic
 * route param through.
 */
export default function ResultsPage({
  params,
}: {
  params: { trialId: string };
}) {
  return (
    <div className="mx-auto max-w-[960px] px-4 py-12">
      <ResultsWorkspace trialId={params.trialId} />
    </div>
  );
}
